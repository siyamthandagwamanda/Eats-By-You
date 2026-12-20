import { pool } from '../config/pool';
import { HttpError } from '../middleware/errorHandler';
import { readObject, readOptionalText, readText, readWhole } from './inputReaders';
import { loadOrders } from './orderService';
import type { Order } from './orderService';
import { NEXT_STATUS, ORDER_CODES } from './statusCodes';
import type { OrderStatus } from './statusCodes';


const SOLD = `o.status NOT IN ('pending_payment', 'cancelled')`;

export async function getStats(days: number) {
  const [revenue, totals, topItems, kinds, categories] = await Promise.all([

    pool.query(
      `SELECT to_char(d.day, 'YYYY-MM-DD') AS day,
              COALESCE(SUM(o.total_cents), 0)::int AS revenue_cents,
              COUNT(o.id)::int AS orders
         FROM generate_series(current_date - ($1::int - 1), current_date, interval '1 day') AS d(day)
         LEFT JOIN orders o ON o.created_at::date = d.day::date AND ${SOLD}
        GROUP BY d.day ORDER BY d.day`,
      [days],
    ),
    pool.query(
      `SELECT COALESCE(SUM(total_cents), 0)::int AS revenue_cents,
              COUNT(*)::int AS orders,
              COALESCE(ROUND(AVG(total_cents)), 0)::int AS avg_order_cents,
              COALESCE(SUM(total_cents) FILTER (WHERE created_at::date = current_date), 0)::int AS today_revenue_cents,
              (COUNT(*) FILTER (WHERE created_at::date = current_date))::int AS today_orders
         FROM orders o
        WHERE ${SOLD} AND created_at >= current_date - ($1::int - 1)`,
      [days],
    ),
    pool.query(
      `SELECT oi.item_name_snapshot AS name, SUM(oi.quantity)::int AS quantity
         FROM order_items oi JOIN orders o ON o.id = oi.order_id
        WHERE ${SOLD} AND o.created_at >= current_date - ($1::int - 1)
        GROUP BY oi.item_name_snapshot ORDER BY quantity DESC LIMIT 3`,
      [days],
    ),
    pool.query(
      `SELECT oi.kind, SUM(oi.quantity)::int AS quantity,
              (SUM(oi.quantity) FILTER (WHERE o.created_at::date = current_date))::int AS today
         FROM order_items oi JOIN orders o ON o.id = oi.order_id
        WHERE ${SOLD} AND o.created_at >= current_date - ($1::int - 1)
        GROUP BY oi.kind`,
      [days],
    ),
    pool.query(
      `SELECT COALESCE(c.name, 'Removed items') AS category, SUM(oi.line_total_cents)::int AS revenue_cents
         FROM order_items oi
         JOIN orders o ON o.id = oi.order_id
         LEFT JOIN menu_items m ON m.id = oi.menu_item_id
         LEFT JOIN categories c ON c.id = m.category_id
        WHERE ${SOLD} AND o.created_at >= current_date - ($1::int - 1)
        GROUP BY 1 ORDER BY revenue_cents DESC`,
      [days],
    ),
  ]);

  const kindSplit = { menu: 0, edited: 0, crafted: 0 };
  let craftedToday = 0;
  for (const row of kinds.rows) {
    kindSplit[row.kind as keyof typeof kindSplit] = row.quantity;
    if (row.kind === 'crafted') craftedToday = row.today ?? 0;
  }

  const t = totals.rows[0];
  return {
    days,
    kpis: {
      revenueCents: t.revenue_cents,
      orders: t.orders,
      avgOrderCents: t.avg_order_cents,
      todayRevenueCents: t.today_revenue_cents,
      todayOrders: t.today_orders,
      craftedToday,
    },
    revenueByDay: revenue.rows.map((row) => ({ day: row.day, revenueCents: row.revenue_cents, orders: row.orders })),
    topItems: topItems.rows,
    kindSplit,
    salesByCategory: categories.rows.map((row) => ({ category: row.category, revenueCents: row.revenue_cents })),
  };
}


export async function listRecentOrders(status: string | undefined): Promise<Order[]> {
  if (status !== undefined && !(status in ORDER_CODES)) {
    throw new HttpError(400, 'VALIDATION_ERROR', 'Unknown order status.');
  }
  const result = await pool.query(
    `SELECT * FROM orders
      WHERE created_at >= now() - interval '48 hours'
        AND ($1::order_status IS NULL OR status = $1::order_status)
      ORDER BY created_at DESC LIMIT 50`,
    [status ?? null],
  );
  return loadOrders(result.rows);
}

export async function changeOrderStatus(reference: string, body: unknown): Promise<Order> {
  const data = readObject(body, 'Status change');
  const next = data.status as OrderStatus;
  if (typeof next !== 'string' || !(next in ORDER_CODES)) {
    throw new HttpError(400, 'VALIDATION_ERROR', 'Unknown order status.');
  }

  const current = await pool.query('SELECT status FROM orders WHERE reference = $1', [reference]);
  if (current.rows.length === 0) {
    throw new HttpError(404, 'NOT_FOUND', 'Order not found.');
  }
  const from = current.rows[0].status as OrderStatus;
  if (!NEXT_STATUS[from].includes(next)) {
    throw new HttpError(409, 'INVALID_STATUS', `An order at ${ORDER_CODES[from]} cannot move to ${ORDER_CODES[next]}.`);
  }


  const updated = await pool.query(
    'UPDATE orders SET status = $2 WHERE reference = $1 AND status = $3 RETURNING *',
    [reference, next, from],
  );
  if (updated.rows.length === 0) {
    throw new HttpError(409, 'INVALID_STATUS', 'This order was just changed by someone else. Refresh and try again.');
  }
  const [order] = await loadOrders(updated.rows);
  return order;
}


export async function listAllMenuItems() {
  const result = await pool.query(
    `SELECT m.id, m.name, m.description, m.price_cents, m.image_url, m.is_craft, m.is_available,
            c.id AS category_id, c.name AS category_name
       FROM menu_items m JOIN categories c ON c.id = m.category_id
      ORDER BY c.position, m.id`,
  );
  const categories = await pool.query(
    `SELECT c.id, c.name, c.position, COUNT(m.id)::int AS item_count
       FROM categories c LEFT JOIN menu_items m ON m.category_id = c.id
      GROUP BY c.id ORDER BY c.position, c.id`,
  );
  return {
    categories: categories.rows.map((row) => ({ id: Number(row.id), name: row.name, position: row.position, itemCount: row.item_count })),
    items: result.rows.map((row) => ({
      id: Number(row.id),
      name: row.name,
      description: row.description,
      priceCents: row.price_cents,
      imageUrl: row.image_url,
      isCraft: row.is_craft,
      isAvailable: row.is_available,
      categoryId: Number(row.category_id),
      categoryName: row.category_name,
    })),
  };
}

function readImageUrl(value: unknown): string | null {
  const url = readOptionalText(value, 'Image URL', 500);
  if (url !== null && !/^https:\/\//.test(url)) {
    throw new HttpError(400, 'VALIDATION_ERROR', 'Image URL must start with https://');
  }
  return url;
}

export async function createMenuItem(body: unknown) {
  const data = readObject(body, 'Meal');
  const result = await pool.query(
    `INSERT INTO menu_items (category_id, name, description, price_cents, image_url, is_craft)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
    [
      readWhole(data.categoryId, 'Category', 1, Number.MAX_SAFE_INTEGER),
      readText(data.name, 'Name', 80),
      readText(data.description, 'Description', 400),
      readWhole(data.priceCents, 'Price (cents)', 1, 10_000_000),
      readImageUrl(data.imageUrl),
      data.isCraft === true,
    ],
  ).catch((error) => {
    if (error.code === '23503') throw new HttpError(400, 'VALIDATION_ERROR', 'That category does not exist.');
    throw error;
  });
  return { id: Number(result.rows[0].id) };
}


export async function updateMenuItem(id: number, body: unknown) {
  const data = readObject(body, 'Meal');
  const result = await pool.query(
    `UPDATE menu_items SET
        category_id  = COALESCE($2, category_id),
        name         = COALESCE($3, name),
        description  = COALESCE($4, description),
        price_cents  = COALESCE($5, price_cents),
        image_url    = CASE WHEN $6::boolean THEN $7 ELSE image_url END,
        is_available = COALESCE($8, is_available)
      WHERE id = $1 RETURNING id`,
    [
      id,
      data.categoryId === undefined ? null : readWhole(data.categoryId, 'Category', 1, Number.MAX_SAFE_INTEGER),
      data.name === undefined ? null : readText(data.name, 'Name', 80),
      data.description === undefined ? null : readText(data.description, 'Description', 400),
      data.priceCents === undefined ? null : readWhole(data.priceCents, 'Price (cents)', 1, 10_000_000),
      data.imageUrl !== undefined,
      data.imageUrl === undefined ? null : readImageUrl(data.imageUrl),
      typeof data.isAvailable === 'boolean' ? data.isAvailable : null,
    ],
  );
  if (result.rows.length === 0) {
    throw new HttpError(404, 'NOT_FOUND', 'Meal not found.');
  }
  return { id };
}

export async function deleteMenuItem(id: number): Promise<void> {
  const result = await pool.query('DELETE FROM menu_items WHERE id = $1', [id]);
  if (result.rowCount === 0) {
    throw new HttpError(404, 'NOT_FOUND', 'Meal not found.');
  }
}

export async function createCategory(body: unknown) {
  const data = readObject(body, 'Category');
  const name = readText(data.name, 'Name', 40);
  try {
    const result = await pool.query(
      'INSERT INTO categories (name, position) VALUES ($1, (SELECT COALESCE(MAX(position), 0) + 1 FROM categories)) RETURNING id',
      [name],
    );
    return { id: Number(result.rows[0].id) };
  } catch (error) {
    if ((error as { code?: string }).code === '23505') {
      throw new HttpError(409, 'NAME_TAKEN', 'A category with this name already exists.');
    }
    throw error;
  }
}

export async function deleteCategory(id: number): Promise<void> {
  const used = await pool.query('SELECT 1 FROM menu_items WHERE category_id = $1 LIMIT 1', [id]);
  if (used.rows.length > 0) {
    throw new HttpError(409, 'CATEGORY_IN_USE', 'Move or delete the meals in this category first.');
  }
  const result = await pool.query('DELETE FROM categories WHERE id = $1', [id]);
  if (result.rowCount === 0) {
    throw new HttpError(404, 'NOT_FOUND', 'Category not found.');
  }
}

export async function updateRestaurant(body: unknown) {
  const data = readObject(body, 'Restaurant');
  await pool.query(
    `UPDATE restaurant SET
        name               = COALESCE($1, name),
        phone              = COALESCE($2, phone),
        address            = COALESCE($3, address),
        delivery_fee_cents = COALESCE($4, delivery_fee_cents),
        opening_hours      = COALESCE($5, opening_hours),
        updated_at         = now()
      WHERE id = 1`,
    [
      data.name === undefined ? null : readText(data.name, 'Name', 80),
      data.phone === undefined ? null : readText(data.phone, 'Phone', 20),
      data.address === undefined ? null : readText(data.address, 'Address', 160),
      data.deliveryFeeCents === undefined ? null : readWhole(data.deliveryFeeCents, 'Delivery fee (cents)', 0, 100_000),
      data.openingHours === undefined ? null : JSON.stringify(readObject(data.openingHours, 'Opening hours')),
    ],
  );
}