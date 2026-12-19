import { randomBytes } from 'node:crypto';
import type { PoolClient } from 'pg';
import { pool } from '../config/pool';
import { HttpError } from '../middleware/errorHandler';
import { readObject, readOptionalText, readWhole } from './inputReaders';
import { ORDER_CODES } from './statusCodes';
import type { OrderStatus } from './statusCodes';


export interface CartLineInput {
  menuItemId: number;
  quantity: number;
  optionIds: number[];
  ingredientEdits: { ingredientId: number; action: 'remove' | 'extra'; quantity: number }[];
}

export interface CreateOrderInput {
  addressId: number;
  cardId: number | null;
  note: string | null;
  items: CartLineInput[];
}

export interface OrderChoice {
  type: 'option' | 'ingredient_removed' | 'ingredient_extra';
  group: string;
  label: string;
  quantity: number;
  priceCents: number;
}

export interface OrderItem {
  menuItemId: number | null;
  kind: 'menu' | 'edited' | 'crafted';
  name: string;
  unitPriceCents: number;
  quantity: number;
  lineTotalCents: number;
  choices: OrderChoice[];
}

export interface Order {
  reference: string;
  status: OrderStatus;
  statusCode: string;
  customerName: string;
  customerPhone: string;
  dropOffAddress: string;
  cardBrand: string | null;
  cardLast4: string | null;
  subtotalCents: number;
  deliveryFeeCents: number;
  totalCents: number;
  note: string | null;
  createdAt: string;
  items: OrderItem[];
}

function invalid(message: string): HttpError {
  return new HttpError(400, 'VALIDATION_ERROR', message);
}

function readIdList(value: unknown, name: string): number[] {
  if (value === undefined) return [];
  if (!Array.isArray(value)) throw invalid(`${name} must be a list.`);
  return value.map((id) => readWhole(id, name, 1, Number.MAX_SAFE_INTEGER));
}

export function parseCreateOrderInput(body: unknown): CreateOrderInput {
  const data = readObject(body, 'Order');
  if (!Array.isArray(data.items) || data.items.length === 0 || data.items.length > 30) {
    throw invalid('Your cart is empty.');
  }

  const items = data.items.map((raw): CartLineInput => {
    const line = readObject(raw, 'Cart item');
    const edits = line.ingredientEdits === undefined ? [] : line.ingredientEdits;
    if (!Array.isArray(edits)) throw invalid('Ingredient changes must be a list.');

    return {
      menuItemId: readWhole(line.menuItemId, 'Meal', 1, Number.MAX_SAFE_INTEGER),
      quantity: readWhole(line.quantity, 'Quantity', 1, 50),
      optionIds: readIdList(line.optionIds, 'Options'),
      ingredientEdits: edits.map((rawEdit) => {
        const edit = readObject(rawEdit, 'Ingredient change');
        if (edit.action !== 'remove' && edit.action !== 'extra') {
          throw invalid('Ingredient change must be "remove" or "extra".');
        }
        return {
          ingredientId: readWhole(edit.ingredientId, 'Ingredient', 1, Number.MAX_SAFE_INTEGER),
          action: edit.action,
          quantity: edit.action === 'extra' ? readWhole(edit.quantity ?? 1, 'Extra quantity', 1, 10) : 1,
        };
      }),
    };
  });

  return {
    addressId: readWhole(data.addressId, 'Address', 1, Number.MAX_SAFE_INTEGER),
    cardId: data.cardId === undefined || data.cardId === null ? null : readWhole(data.cardId, 'Card', 1, Number.MAX_SAFE_INTEGER),
    note: readOptionalText(data.note, 'Note', 300),
    items,
  };
}

function newReference(): string {
  return `ORD-${randomBytes(3).toString('hex').toUpperCase()}`;
}

type PricedLine = {
  menuItemId: number;
  kind: OrderItem['kind'];
  name: string;
  unitPriceCents: number;
  quantity: number;
  choices: (OrderChoice & { optionId: number | null; ingredientId: number | null })[];
};


async function priceLine(client: PoolClient, line: CartLineInput): Promise<PricedLine> {
  const itemResult = await client.query(
    'SELECT id, name, price_cents, is_craft FROM menu_items WHERE id = $1 AND is_available',
    [line.menuItemId],
  );
  if (itemResult.rows.length === 0) {
    throw new HttpError(409, 'ITEM_UNAVAILABLE', 'A meal in your cart is no longer available.');
  }
  const item = itemResult.rows[0];
  const choices: PricedLine['choices'] = [];
  let unitPrice = item.price_cents as number;


  if (new Set(line.optionIds).size !== line.optionIds.length) {
    throw invalid(`${item.name}: an option was chosen twice.`);
  }
  const groupResult = await client.query(
    `SELECT g.id, g.title, g.min_select, g.max_select, g.price_mode, o.id AS option_id, o.label, o.price_cents
       FROM option_groups g LEFT JOIN options o ON o.group_id = g.id
      WHERE g.menu_item_id = $1`,
    [item.id],
  );
  const optionsById = new Map(groupResult.rows.filter((row) => row.option_id !== null).map((row) => [Number(row.option_id), row]));
  for (const optionId of line.optionIds) {
    if (!optionsById.has(optionId)) {
      throw invalid(`${item.name}: one of the chosen options does not belong to this meal.`);
    }
  }
  const groups = new Map<number, { title: string; min: number; max: number; picked: number }>();
  for (const row of groupResult.rows) {
    groups.set(Number(row.id), { title: row.title, min: row.min_select, max: row.max_select, picked: 0 });
  }
  for (const optionId of line.optionIds) {
    const row = optionsById.get(optionId)!;
    groups.get(Number(row.id))!.picked += 1;
    const price = row.price_mode === 'addon' ? (row.price_cents as number) : 0;
    unitPrice += price;
    choices.push({ type: 'option', group: row.title, label: row.label, quantity: 1, priceCents: price, optionId, ingredientId: null });
  }
  for (const group of groups.values()) {
    if (group.picked < group.min || group.picked > group.max) {
      throw invalid(`${item.name}: choose ${group.min === group.max ? group.min : `${group.min} to ${group.max}`} for ${group.title}.`);
    }
  }


  if (line.ingredientEdits.length > 0) {
    const recipeResult = await client.query(
      `SELECT r.ingredient_id, i.name, r.removable, r.max_extra, r.extra_price_cents
         FROM menu_item_ingredients r JOIN ingredients i ON i.id = r.ingredient_id
        WHERE r.menu_item_id = $1`,
      [item.id],
    );
    const recipe = new Map(recipeResult.rows.map((row) => [Number(row.ingredient_id), row]));
    const seen = new Set<number>();

    for (const edit of line.ingredientEdits) {
      const ingredient = recipe.get(edit.ingredientId);
      if (ingredient === undefined) {
        throw invalid(`${item.name}: you can only change ingredients that are in this meal.`);
      }
      if (seen.has(edit.ingredientId)) {
        throw invalid(`${item.name}: ${ingredient.name} was changed twice.`);
      }
      seen.add(edit.ingredientId);

      if (edit.action === 'remove') {
        if (!ingredient.removable) {
          throw invalid(`${item.name}: ${ingredient.name} cannot be removed.`);
        }
        choices.push({ type: 'ingredient_removed', group: 'Ingredients', label: ingredient.name, quantity: 1, priceCents: 0, optionId: null, ingredientId: edit.ingredientId });
      } else {
        if (edit.quantity > ingredient.max_extra) {
          throw invalid(`${item.name}: at most ${ingredient.max_extra} extra ${ingredient.name}.`);
        }
        const price = (ingredient.extra_price_cents as number) * edit.quantity;
        unitPrice += price;
        choices.push({ type: 'ingredient_extra', group: 'Ingredients', label: ingredient.name, quantity: edit.quantity, priceCents: price, optionId: null, ingredientId: edit.ingredientId });
      }
    }
  }

  const kind: OrderItem['kind'] = item.is_craft ? 'crafted' : line.ingredientEdits.length > 0 ? 'edited' : 'menu';
  return { menuItemId: Number(item.id), kind, name: item.name, unitPriceCents: unitPrice, quantity: line.quantity, choices };
}

export async function createOrder(userId: number, input: CreateOrderInput): Promise<Order> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const userResult = await client.query('SELECT name, surname, phone FROM users WHERE id = $1', [userId]);
    const user = userResult.rows[0];

    const addressResult = await client.query(
      'SELECT street, suburb, city, postal_code FROM addresses WHERE id = $1 AND user_id = $2',
      [input.addressId, userId],
    );
    if (addressResult.rows.length === 0) {
      throw new HttpError(404, 'NOT_FOUND', 'Drop-off address not found.');
    }
    const address = addressResult.rows[0];
    const dropOff = [address.street, address.suburb, address.city, address.postal_code].filter(Boolean).join(', ');

    let card: { brand: string; last4: string } | null = null;
    if (input.cardId !== null) {
      const cardResult = await client.query('SELECT brand, last4 FROM payment_cards WHERE id = $1 AND user_id = $2', [input.cardId, userId]);
      if (cardResult.rows.length === 0) {
        throw new HttpError(404, 'NOT_FOUND', 'Card not found.');
      }
      card = cardResult.rows[0];
    }

    const restaurantResult = await client.query('SELECT delivery_fee_cents FROM restaurant WHERE id = 1');
    const deliveryFee = (restaurantResult.rows[0]?.delivery_fee_cents as number | undefined) ?? 0;

    const lines: PricedLine[] = [];
    for (const line of input.items) {
      lines.push(await priceLine(client, line));
    }
    const subtotal = lines.reduce((sum, line) => sum + line.unitPriceCents * line.quantity, 0);

    const orderResult = await client.query(
      `INSERT INTO orders (reference, user_id, customer_name, customer_phone, drop_off_address,
                           card_brand, card_last4, subtotal_cents, delivery_fee_cents, total_cents, note)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) RETURNING id, reference`,
      [newReference(), userId, `${user.name} ${user.surname}`, user.phone, dropOff,
        card?.brand ?? null, card?.last4 ?? null, subtotal, deliveryFee, subtotal + deliveryFee, input.note],
    );
    const orderId = Number(orderResult.rows[0].id);

    for (const line of lines) {
      const itemResult = await client.query(
        `INSERT INTO order_items (order_id, menu_item_id, kind, item_name_snapshot, unit_price_snapshot_cents, quantity, line_total_cents)
         VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
        [orderId, line.menuItemId, line.kind, line.name, line.unitPriceCents, line.quantity, line.unitPriceCents * line.quantity],
      );
      for (const choice of line.choices) {
        await client.query(
          `INSERT INTO order_item_choices (order_item_id, type, option_id, ingredient_id, group_title_snapshot, label_snapshot, quantity, price_snapshot_cents)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
          [itemResult.rows[0].id, choice.type, choice.optionId, choice.ingredientId, choice.group, choice.label, choice.quantity, choice.priceCents],
        );
      }
    }

    await client.query('COMMIT');
    return getOrder(orderResult.rows[0].reference, { userId });
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}


export async function loadOrders(orderRows: Record<string, unknown>[]): Promise<Order[]> {
  if (orderRows.length === 0) return [];
  const ids = orderRows.map((row) => Number(row.id));

  const itemResult = await pool.query(
    `SELECT oi.id, oi.order_id, oi.menu_item_id, oi.kind, oi.item_name_snapshot, oi.unit_price_snapshot_cents,
            oi.quantity, oi.line_total_cents,
            c.type, c.group_title_snapshot, c.label_snapshot, c.quantity AS choice_quantity, c.price_snapshot_cents
       FROM order_items oi LEFT JOIN order_item_choices c ON c.order_item_id = oi.id
      WHERE oi.order_id = ANY($1)
      ORDER BY oi.id, c.id`,
    [ids],
  );

  const itemsByOrder = new Map<number, Map<number, OrderItem>>();
  for (const row of itemResult.rows) {
    const orderItems = itemsByOrder.get(Number(row.order_id)) ?? new Map<number, OrderItem>();
    itemsByOrder.set(Number(row.order_id), orderItems);
    let item = orderItems.get(Number(row.id));
    if (item === undefined) {
      item = {
        menuItemId: row.menu_item_id === null ? null : Number(row.menu_item_id),
        kind: row.kind,
        name: row.item_name_snapshot,
        unitPriceCents: row.unit_price_snapshot_cents,
        quantity: row.quantity,
        lineTotalCents: row.line_total_cents,
        choices: [],
      };
      orderItems.set(Number(row.id), item);
    }
    if (row.type !== null) {
      item.choices.push({ type: row.type, group: row.group_title_snapshot, label: row.label_snapshot, quantity: row.choice_quantity, priceCents: row.price_snapshot_cents });
    }
  }

  return orderRows.map((row) => ({
    reference: row.reference as string,
    status: row.status as OrderStatus,
    statusCode: ORDER_CODES[row.status as OrderStatus],
    customerName: row.customer_name as string,
    customerPhone: row.customer_phone as string,
    dropOffAddress: row.drop_off_address as string,
    cardBrand: row.card_brand as string | null,
    cardLast4: row.card_last4 as string | null,
    subtotalCents: row.subtotal_cents as number,
    deliveryFeeCents: row.delivery_fee_cents as number,
    totalCents: row.total_cents as number,
    note: row.note as string | null,
    createdAt: (row.created_at as Date).toISOString(),
    items: [...(itemsByOrder.get(Number(row.id))?.values() ?? [])],
  }));
}


export async function getOrder(reference: string, viewer: { userId: number; isAdmin?: boolean }): Promise<Order> {
  const result = await pool.query('SELECT * FROM orders WHERE reference = $1', [reference]);
  const row = result.rows[0];
  if (row === undefined || (!viewer.isAdmin && Number(row.user_id) !== viewer.userId)) {
    throw new HttpError(404, 'NOT_FOUND', 'Order not found.');
  }
  const [order] = await loadOrders([row]);
  return order;
}

export async function listMyOrders(userId: number): Promise<Order[]> {
  const result = await pool.query(
    'SELECT * FROM orders WHERE user_id = $1 ORDER BY created_at DESC LIMIT 20',
    [userId],
  );
  return loadOrders(result.rows);
}