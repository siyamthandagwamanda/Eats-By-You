import { pool } from '../config/pool';
import { HttpError } from '../middleware/errorHandler';

export interface Restaurant {
  name: string;
  phone: string | null;
  address: string | null;
  deliveryFeeCents: number;
  openingHours: Record<string, string>;
}


export interface MenuCard {
  id: number;
  name: string;
  description: string;
  priceCents: number;
  imageUrl: string | null;
  isCraft: boolean;
  isEditable: boolean; 
}

export interface MenuSection {
  id: number;
  name: string;
  items: MenuCard[];
}

export interface RecipeIngredient {
  ingredientId: number;
  name: string;
  removable: boolean;
  maxExtra: number;
  extraPriceCents: number;
}

export interface OptionGroup {
  id: number;
  title: string;
  kind: 'single' | 'multi';
  minSelect: number;
  maxSelect: number;
  priceMode: 'included' | 'addon';
  options: { id: number; label: string; priceCents: number }[];
}

export interface MenuItemDetail extends MenuCard {
  categoryId: number;
  categoryName: string;
  recipe: RecipeIngredient[];
  optionGroups: OptionGroup[];
}

export async function getRestaurant(): Promise<Restaurant> {
  const result = await pool.query(
    'SELECT name, phone, address, delivery_fee_cents, opening_hours FROM restaurant WHERE id = 1',
  );
  if (result.rows.length === 0) {
    throw new HttpError(404, 'NOT_FOUND', 'Restaurant details are not set up yet.');
  }
  const row = result.rows[0];
  return {
    name: row.name,
    phone: row.phone,
    address: row.address,
    deliveryFeeCents: row.delivery_fee_cents,
    openingHours: row.opening_hours,
  };
}


export async function getMenu(): Promise<MenuSection[]> {
  const result = await pool.query(`
    SELECT c.id AS category_id, c.name AS category_name,
           m.id, m.name, m.description, m.price_cents, m.image_url, m.is_craft,
           EXISTS (
             SELECT 1 FROM menu_item_ingredients r
              WHERE r.menu_item_id = m.id AND (r.removable OR r.max_extra > 0)
           ) AS is_editable
      FROM categories c
      JOIN menu_items m ON m.category_id = c.id AND m.is_available
     ORDER BY c.position, c.id, m.id
  `);

  const sections: MenuSection[] = [];
  for (const row of result.rows) {
    let section = sections[sections.length - 1];
    if (section === undefined || section.id !== Number(row.category_id)) {
      section = { id: Number(row.category_id), name: row.category_name, items: [] };
      sections.push(section);
    }
    section.items.push({
      id: Number(row.id),
      name: row.name,
      description: row.description,
      priceCents: row.price_cents,
      imageUrl: row.image_url,
      isCraft: row.is_craft,
      isEditable: row.is_editable,
    });
  }
  return sections;
}


export async function getMenuItem(id: number): Promise<MenuItemDetail> {
  const itemResult = await pool.query(
    `SELECT m.id, m.name, m.description, m.price_cents, m.image_url, m.is_craft,
            c.id AS category_id, c.name AS category_name
       FROM menu_items m JOIN categories c ON c.id = m.category_id
      WHERE m.id = $1 AND m.is_available`,
    [id],
  );
  if (itemResult.rows.length === 0) {
    throw new HttpError(404, 'NOT_FOUND', 'This meal is not available.');
  }
  const item = itemResult.rows[0];

  const recipeResult = await pool.query(
    `SELECT i.id, i.name, r.removable, r.max_extra, r.extra_price_cents
       FROM menu_item_ingredients r JOIN ingredients i ON i.id = r.ingredient_id
      WHERE r.menu_item_id = $1
      ORDER BY r.position`,
    [id],
  );
  const recipe: RecipeIngredient[] = recipeResult.rows.map((row) => ({
    ingredientId: Number(row.id),
    name: row.name,
    removable: row.removable,
    maxExtra: row.max_extra,
    extraPriceCents: row.extra_price_cents,
  }));

  const groupResult = await pool.query(
    `SELECT g.id, g.title, g.kind, g.min_select, g.max_select, g.price_mode,
            o.id AS option_id, o.label, o.price_cents
       FROM option_groups g LEFT JOIN options o ON o.group_id = g.id
      WHERE g.menu_item_id = $1
      ORDER BY g.position, g.id, o.position, o.id`,
    [id],
  );
  const optionGroups: OptionGroup[] = [];
  for (const row of groupResult.rows) {
    let group = optionGroups[optionGroups.length - 1];
    if (group === undefined || group.id !== Number(row.id)) {
      group = {
        id: Number(row.id),
        title: row.title,
        kind: row.kind,
        minSelect: row.min_select,
        maxSelect: row.max_select,
        priceMode: row.price_mode,
        options: [],
      };
      optionGroups.push(group);
    }
    if (row.option_id !== null) {
      group.options.push({ id: Number(row.option_id), label: row.label, priceCents: row.price_cents });
    }
  }

  return {
    id: Number(item.id),
    name: item.name,
    description: item.description,
    priceCents: item.price_cents,
    imageUrl: item.image_url,
    isCraft: item.is_craft,
    isEditable: recipe.some((ingredient) => ingredient.removable || ingredient.maxExtra > 0),
    categoryId: Number(item.category_id),
    categoryName: item.category_name,
    recipe,
    optionGroups,
  };
}