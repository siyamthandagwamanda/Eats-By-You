import type { PoolClient } from 'pg';
import { pool } from '../config/pool';


type GroupSeed = {
  title: string;
  kind: 'single' | 'multi';
  min: number;
  max: number;
  priceMode: 'included' | 'addon';
  options: [label: string, priceCents: number][];
};

type RecipeSeed = [ingredient: string, removable: boolean, maxExtra: number, extraPriceCents: number];

type MealSeed = {
  category: string;
  name: string;
  description: string;
  priceCents: number;
  isCraft?: boolean;
  recipe?: RecipeSeed[];
  groups?: GroupSeed[];
};

const CATEGORIES = ['Craft your own', 'Starters', 'Burgers', 'Bowls', 'Mains', 'Desserts', 'Beverages', 'Alcohol'];


const SIDES: GroupSeed = {
  title: 'Sides', kind: 'multi', min: 1, max: 2, priceMode: 'included',
  options: [['Chips', 0], ['Pap', 0], ['Side salad', 0], ['Onion rings', 0]],
};
const DRINK: GroupSeed = {
  title: 'Drink', kind: 'single', min: 0, max: 1, priceMode: 'addon',
  options: [['Coke 330ml', 1800], ['Sprite 330ml', 1800], ['Still water', 1500]],
};
const EXTRAS: GroupSeed = {
  title: 'Extras', kind: 'multi', min: 0, max: 3, priceMode: 'addon',
  options: [['Extra chips', 2500], ['Cheese sauce', 1200], ['Peri-peri sauce', 800]],
};

const MEALS: MealSeed[] = [
  
  {
    category: 'Craft your own', name: 'Build your Bowl', isCraft: true, priceCents: 5500,
    description: 'Start with a base, then make every layer yours.',
    groups: [
      { title: 'Base', kind: 'single', min: 1, max: 1, priceMode: 'included', options: [['Brown rice', 0], ['Quinoa', 0], ['Mixed greens', 0]] },
      { title: 'Protein', kind: 'single', min: 1, max: 1, priceMode: 'addon', options: [['Grilled chicken', 2500], ['Beef strips', 3000], ['Falafel', 2000]] },
      { title: 'Veggies', kind: 'multi', min: 1, max: 5, priceMode: 'addon', options: [['Corn', 600], ['Cucumber', 600], ['Peppers', 600], ['Red onion', 600], ['Avocado', 1500]] },
      { title: 'Sauce', kind: 'single', min: 1, max: 1, priceMode: 'included', options: [['Peri-peri', 0], ['Garlic aioli', 0], ['Sweet chilli', 0]] },
    ],
  },
  {
    category: 'Craft your own', name: 'Build your Burger', isCraft: true, priceCents: 6500,
    description: 'Pick your bun, patty, toppings and sauce.',
    groups: [
      { title: 'Bun', kind: 'single', min: 1, max: 1, priceMode: 'included', options: [['Brioche', 0], ['Sesame', 0], ['Lettuce wrap', 0]] },
      { title: 'Patty', kind: 'single', min: 1, max: 1, priceMode: 'addon', options: [['Beef', 2500], ['Chicken', 2000], ['Veggie', 1800]] },
      { title: 'Toppings', kind: 'multi', min: 0, max: 5, priceMode: 'addon', options: [['Cheddar', 1000], ['Bacon', 2000], ['Fried egg', 1200], ['Jalapeños', 800], ['Caramelised onion', 800]] },
      { title: 'Sauce', kind: 'single', min: 1, max: 1, priceMode: 'included', options: [['House sauce', 0], ['BBQ', 0], ['Peri-peri', 0]] },
      SIDES,
    ],
  },
  {
    category: 'Craft your own', name: 'Build your Wrap', isCraft: true, priceCents: 4500,
    description: 'Wrap it your way, from filling to sauce.',
    groups: [
      { title: 'Filling', kind: 'single', min: 1, max: 1, priceMode: 'addon', options: [['Chicken strips', 2500], ['Beef strips', 3000], ['Halloumi', 2500]] },
      { title: 'Veggies', kind: 'multi', min: 1, max: 4, priceMode: 'addon', options: [['Lettuce', 400], ['Tomato', 400], ['Cucumber', 400], ['Peppers', 600]] },
      { title: 'Sauce', kind: 'single', min: 1, max: 1, priceMode: 'included', options: [['Garlic aioli', 0], ['Sweet chilli', 0], ['Tzatziki', 0]] },
    ],
  },


  {
    category: 'Starters', name: 'Chicken Wings', priceCents: 6900,
    description: 'Six crispy wings tossed in your choice of sauce.',
    recipe: [['Chicken wings', false, 0, 0], ['Peri-peri sauce', true, 1, 800], ['Spring onion', true, 1, 300]],
    groups: [DRINK],
  },
  {
    category: 'Starters', name: 'Loaded Nachos', priceCents: 5900,
    description: 'Corn chips with cheese sauce, salsa and jalapeños.',
    recipe: [['Corn chips', false, 0, 0], ['Cheese sauce', true, 2, 1200], ['Tomato salsa', true, 1, 600], ['Jalapeños', true, 2, 800]],
  },
  {
    category: 'Burgers', name: 'Classic Beef Burger', priceCents: 8990,
    description: '200g beef patty, cheddar, lettuce, tomato, onion and house sauce on brioche.',
    recipe: [
      ['Brioche bun', false, 0, 0], ['Beef patty', false, 1, 2500], ['Cheddar', true, 2, 1000],
      ['Lettuce', true, 1, 300], ['Tomato', true, 1, 300], ['Onion', true, 1, 300], ['House sauce', true, 1, 500],
    ],
    groups: [SIDES, DRINK, EXTRAS],
  },
  {
    category: 'Burgers', name: 'Peri-Peri Chicken Burger', priceCents: 8490,
    description: 'Grilled peri-peri chicken breast, lettuce, tomato and garlic aioli.',
    recipe: [['Sesame bun', false, 0, 0], ['Chicken breast', false, 1, 2000], ['Lettuce', true, 1, 300], ['Tomato', true, 1, 300], ['Garlic aioli', true, 1, 500]],
    groups: [SIDES, DRINK, EXTRAS],
  },
  {
    category: 'Bowls', name: 'Chicken Power Bowl', priceCents: 9500,
    description: 'Brown rice, grilled chicken, avocado, corn and peri-peri.',
    recipe: [['Brown rice', false, 1, 1000], ['Grilled chicken', false, 1, 2500], ['Avocado', true, 1, 1500], ['Corn', true, 1, 600], ['Peri-peri sauce', true, 1, 800]],
    groups: [DRINK],
  },
  {
    category: 'Mains', name: 'Ribs & Chips', priceCents: 15900,
    description: '400g basted pork ribs with chips and coleslaw.',
    recipe: [['Pork ribs', false, 0, 0], ['BBQ basting', true, 1, 800], ['Coleslaw', true, 1, 1200]],
    groups: [SIDES, DRINK],
  },
  {
    category: 'Mains', name: 'Grilled Hake', priceCents: 12900,
    description: 'Flame-grilled hake with lemon butter and a side.',
    recipe: [['Hake fillet', false, 0, 0], ['Lemon butter', true, 1, 600]],
    groups: [SIDES, DRINK],
  },
  {
    category: 'Desserts', name: 'Chocolate Lava Cake', priceCents: 6500,
    description: 'Warm chocolate cake with a molten centre and vanilla ice cream.',
    recipe: [['Chocolate cake', false, 0, 0], ['Vanilla ice cream', true, 1, 1500]],
  },
  { category: 'Beverages', name: 'Coke 330ml', priceCents: 1800, description: 'Ice-cold Coca-Cola.' },
  { category: 'Beverages', name: 'Fresh Lemonade', priceCents: 3500, description: 'Freshly squeezed with mint.' },
  { category: 'Alcohol', name: 'Craft Lager 440ml', priceCents: 4500, description: 'Local craft lager. 18+ only.' },
];

async function insertGroups(client: PoolClient, menuItemId: number, groups: GroupSeed[]): Promise<void> {
  for (const [groupPosition, group] of groups.entries()) {
    const groupResult = await client.query<{ id: string }>(
      `INSERT INTO option_groups (menu_item_id, title, kind, min_select, max_select, price_mode, position)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
      [menuItemId, group.title, group.kind, group.min, group.max, group.priceMode, groupPosition],
    );
    for (const [optionPosition, [label, priceCents]] of group.options.entries()) {
      await client.query(
        'INSERT INTO options (group_id, label, price_cents, position) VALUES ($1, $2, $3, $4)',
        [groupResult.rows[0].id, label, priceCents, optionPosition],
      );
    }
  }
}

async function insertRecipe(client: PoolClient, menuItemId: number, recipe: RecipeSeed[]): Promise<void> {
  for (const [position, [ingredient, removable, maxExtra, extraPriceCents]] of recipe.entries()) {
    const ingredientResult = await client.query<{ id: string }>(
      `INSERT INTO ingredients (name) VALUES ($1)
       ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name RETURNING id`,
      [ingredient],
    );
    await client.query(
      `INSERT INTO menu_item_ingredients (menu_item_id, ingredient_id, removable, max_extra, extra_price_cents, position)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [menuItemId, ingredientResult.rows[0].id, removable, maxExtra, extraPriceCents, position],
    );
  }
}

export async function seedDatabase(): Promise<void> {
  const existing = await pool.query<{ count: string }>('SELECT COUNT(*) FROM categories');
  if (Number(existing.rows[0].count) > 0) {
    console.log('Menu already seeded, skipping.');
    return;
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    await client.query(
      `INSERT INTO restaurant (id, name, phone, address, delivery_fee_cents, opening_hours)
       VALUES (1, 'EatsByYou Kitchen', '0110000000', '12 Peter Rd, Johannesburg', 2500, $1)
       ON CONFLICT (id) DO NOTHING`,
      [JSON.stringify({ mon_fri: '10:00-22:00', sat_sun: '09:00-23:00' })],
    );

    const categoryIds = new Map<string, number>();
    for (const [position, name] of CATEGORIES.entries()) {
      const result = await client.query<{ id: string }>(
        'INSERT INTO categories (name, position) VALUES ($1, $2) RETURNING id',
        [name, position],
      );
      categoryIds.set(name, Number(result.rows[0].id));
    }

    for (const meal of MEALS) {
      const result = await client.query<{ id: string }>(
        `INSERT INTO menu_items (category_id, name, description, price_cents, is_craft)
         VALUES ($1, $2, $3, $4, $5) RETURNING id`,
        [categoryIds.get(meal.category), meal.name, meal.description, meal.priceCents, meal.isCraft ?? false],
      );
      const menuItemId = Number(result.rows[0].id);
      await insertRecipe(client, menuItemId, meal.recipe ?? []);
      await insertGroups(client, menuItemId, meal.groups ?? []);
    }

    await client.query('COMMIT');
    console.log(`Seeded ${CATEGORIES.length} categories and ${MEALS.length} menu items.`);
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}