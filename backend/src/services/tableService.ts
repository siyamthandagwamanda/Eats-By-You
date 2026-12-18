import type { PoolClient } from "pg";
import { pool } from "../config/pool";


export async function createEnum(
  client: PoolClient,
  name: string,
  values: string[],
): Promise<void> {

  const list = values.map((val) => `'${val}'`).join(',');

  await client.query(`
    DO $$ BEGIN
      CREATE TYPE ${name} AS ENUM (${list});
    EXCEPTION
      WHEN duplicate_object THEN NULL;
    END $$
  `);
}

export async function createEnums(client: PoolClient): Promise<void> {

  await createEnum(client, 'user_role', ['customer', 'admin']);

 
  await createEnum(client, 'option_kind', ['single', 'multi']);


  await createEnum(client, 'price_mode', ['included', 'addon']);

  
  await createEnum(client, 'order_status', ['pending_payment', 'new', 'being_crafted', 'out_for_delivery', 'delivered', 'cancelled']);

  
  await createEnum(client, 'payment_status', ['pending', 'paid', 'failed']);


  await createEnum(client, 'order_item_kind', ['menu', 'edited', 'crafted']);

  await createEnum(client, 'choice_type', ['option', 'ingredient_removed', 'ingredient_extra']);
}

export async function createTables(client: PoolClient): Promise<void> {

  await client.query(`
    CREATE TABLE IF NOT EXISTS users (
      id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      surname TEXT NOT NULL,
      phone TEXT NOT NULL,
      role user_role NOT NULL DEFAULT 'customer',
      password_hash TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );

    CREATE TABLE IF NOT EXISTS addresses (
      id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      label TEXT NOT NULL DEFAULT 'Home',
      street TEXT NOT NULL,
      suburb TEXT,
      city TEXT NOT NULL,
      postal_code TEXT NOT NULL,
      is_default BOOLEAN NOT NULL DEFAULT false,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE UNIQUE INDEX IF NOT EXISTS addresses_one_default ON addresses (user_id) WHERE is_default;

    -- Never store the full card number or CVC: the number is checked (Luhn) and thrown away
    CREATE TABLE IF NOT EXISTS payment_cards (
      id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      holder_name TEXT NOT NULL,
      brand TEXT NOT NULL,
      last4 CHAR(4) NOT NULL,
      exp_month SMALLINT NOT NULL CHECK (exp_month BETWEEN 1 AND 12),
      exp_year SMALLINT NOT NULL,
      is_default BOOLEAN NOT NULL DEFAULT false,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE UNIQUE INDEX IF NOT EXISTS payment_cards_one_default ON payment_cards (user_id) WHERE is_default;

    -- One row only: the restaurant's details
    CREATE TABLE IF NOT EXISTS restaurant (
      id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
      name TEXT NOT NULL,
      phone TEXT,
      address TEXT,
      delivery_fee_cents INTEGER NOT NULL DEFAULT 0 CHECK (delivery_fee_cents >= 0),
      opening_hours JSONB NOT NULL DEFAULT '{}'::jsonb,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );

    CREATE TABLE IF NOT EXISTS categories (
      id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      name TEXT NOT NULL UNIQUE,
      position INTEGER NOT NULL DEFAULT 0
    );

    -- is_craft = a "Craft your own" item (its steps are option groups)
    CREATE TABLE IF NOT EXISTS menu_items (
      id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      category_id BIGINT NOT NULL REFERENCES categories(id),
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      price_cents INTEGER NOT NULL CHECK (price_cents > 0),
      image_url TEXT,
      is_craft BOOLEAN NOT NULL DEFAULT false,
      is_available BOOLEAN NOT NULL DEFAULT true,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS menu_items_category_idx ON menu_items (category_id);

    -- Sides, drinks, extras and craft steps
    CREATE TABLE IF NOT EXISTS option_groups (
      id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      menu_item_id BIGINT NOT NULL REFERENCES menu_items(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      kind option_kind NOT NULL DEFAULT 'single',
      min_select INTEGER NOT NULL DEFAULT 0 CHECK (min_select >= 0),
      max_select INTEGER NOT NULL DEFAULT 1,
      price_mode price_mode NOT NULL DEFAULT 'included',
      position INTEGER NOT NULL DEFAULT 0,
      CHECK (max_select >= min_select)
    );

    CREATE TABLE IF NOT EXISTS options (
      id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      group_id BIGINT NOT NULL REFERENCES option_groups(id) ON DELETE CASCADE,
      label TEXT NOT NULL,
      price_cents INTEGER NOT NULL DEFAULT 0 CHECK (price_cents >= 0),
      position INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS ingredients (
      id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      name TEXT NOT NULL UNIQUE,
      is_available BOOLEAN NOT NULL DEFAULT true
    );

    -- A meal's recipe: "Make it yours" can only change these rows
    CREATE TABLE IF NOT EXISTS menu_item_ingredients (
      menu_item_id BIGINT NOT NULL REFERENCES menu_items(id) ON DELETE CASCADE,
      ingredient_id BIGINT NOT NULL REFERENCES ingredients(id),
      removable BOOLEAN NOT NULL DEFAULT true,
      max_extra INTEGER NOT NULL DEFAULT 0 CHECK (max_extra >= 0),
      extra_price_cents INTEGER NOT NULL DEFAULT 0 CHECK (extra_price_cents >= 0),
      position INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (menu_item_id, ingredient_id)
    );

    -- Orders keep snapshots (names, prices, address) so history survives menu edits
    CREATE TABLE IF NOT EXISTS orders (
      id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      reference TEXT NOT NULL UNIQUE,
      user_id BIGINT NOT NULL REFERENCES users(id),
      customer_name TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      drop_off_address TEXT NOT NULL,
      card_brand TEXT,
      card_last4 TEXT,
      subtotal_cents INTEGER NOT NULL CHECK (subtotal_cents >= 0),
      delivery_fee_cents INTEGER NOT NULL CHECK (delivery_fee_cents >= 0),
      total_cents INTEGER NOT NULL CHECK (total_cents >= 0),
      currency CHAR(3) NOT NULL DEFAULT 'ZAR',
      status order_status NOT NULL DEFAULT 'pending_payment',
      note TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS orders_user_idx ON orders (user_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS orders_created_idx ON orders (created_at);

    CREATE TABLE IF NOT EXISTS order_items (
      id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      order_id BIGINT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      menu_item_id BIGINT REFERENCES menu_items(id) ON DELETE SET NULL,
      kind order_item_kind NOT NULL DEFAULT 'menu',
      item_name_snapshot TEXT NOT NULL,
      unit_price_snapshot_cents INTEGER NOT NULL CHECK (unit_price_snapshot_cents > 0),
      quantity INTEGER NOT NULL CHECK (quantity BETWEEN 1 AND 50),
      line_total_cents INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS order_items_order_idx ON order_items (order_id);

    -- Chosen options AND ingredient edits for each order item
    CREATE TABLE IF NOT EXISTS order_item_choices (
      id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      order_item_id BIGINT NOT NULL REFERENCES order_items(id) ON DELETE CASCADE,
      type choice_type NOT NULL,
      option_id BIGINT REFERENCES options(id) ON DELETE SET NULL,
      ingredient_id BIGINT REFERENCES ingredients(id) ON DELETE SET NULL,
      group_title_snapshot TEXT NOT NULL,
      label_snapshot TEXT NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
      price_snapshot_cents INTEGER NOT NULL DEFAULT 0
    );
    CREATE INDEX IF NOT EXISTS order_item_choices_item_idx ON order_item_choices (order_item_id);

    CREATE TABLE IF NOT EXISTS payments (
      id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      order_id BIGINT NOT NULL REFERENCES orders(id),
      provider TEXT NOT NULL,
      provider_ref TEXT UNIQUE,
      amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
      status payment_status NOT NULL DEFAULT 'pending',
      paid_at TIMESTAMPTZ
    );
  `);
}

export async function runMigrations(): Promise<void> {

  const client = await pool.connect();
  try {

    await client.query('BEGIN');
    await createEnums(client);
    await createTables(client);
    await client.query('COMMIT');
    console.log('Database schema migrations executed successfully.');

  } catch (error) {

    await client.query('ROLLBACK');
    console.error('Migration failed! Rolling back changes:', error);
    throw error;

  } finally {
    client.release();
  }
}