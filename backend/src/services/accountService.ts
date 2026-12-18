import { pool } from '../config/pool';
import { HttpError } from '../middleware/errorHandler';
import { readObject, readOptionalText, readText } from './inputReaders';
import { parseCardInput } from './cardService';

export interface Address {
  id: number;
  label: string;
  street: string;
  suburb: string | null;
  city: string;
  postalCode: string;
  isDefault: boolean;
}

export interface Card {
  id: number;
  holderName: string;
  brand: string;
  last4: string;
  expMonth: number;
  expYear: number;
  isDefault: boolean;
}

function toAddress(row: Record<string, unknown>): Address {
  return {
    id: Number(row.id),
    label: row.label as string,
    street: row.street as string,
    suburb: row.suburb as string | null,
    city: row.city as string,
    postalCode: row.postal_code as string,
    isDefault: row.is_default as boolean,
  };
}

function toCard(row: Record<string, unknown>): Card {
  return {
    id: Number(row.id),
    holderName: row.holder_name as string,
    brand: row.brand as string,
    last4: row.last4 as string,
    expMonth: row.exp_month as number,
    expYear: row.exp_year as number,
    isDefault: row.is_default as boolean,
  };
}

export async function listAddresses(userId: number): Promise<Address[]> {
  const result = await pool.query(
    'SELECT * FROM addresses WHERE user_id = $1 ORDER BY is_default DESC, id',
    [userId],
  );
  return result.rows.map(toAddress);
}


export async function addAddress(userId: number, body: unknown): Promise<Address> {
  const data = readObject(body, 'Address');
  const label = readOptionalText(data.label, 'Label', 30) ?? 'Other';
  const street = readText(data.street, 'Street', 120);
  const suburb = readOptionalText(data.suburb, 'Suburb', 80);
  const city = readText(data.city, 'City', 80);
  const postalCode = readText(data.postalCode, 'Postal code', 10);
  const makeDefault = data.isDefault === true;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    if (makeDefault) {
      await client.query('UPDATE addresses SET is_default = false WHERE user_id = $1 AND is_default', [userId]);
    }
    const result = await client.query(
      `INSERT INTO addresses (user_id, label, street, suburb, city, postal_code, is_default)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [userId, label, street, suburb, city, postalCode, makeDefault],
    );
    await client.query('COMMIT');
    return toAddress(result.rows[0]);
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export async function listCards(userId: number): Promise<Card[]> {
  const result = await pool.query(
    'SELECT * FROM payment_cards WHERE user_id = $1 ORDER BY is_default DESC, id',
    [userId],
  );
  return result.rows.map(toCard);
}

export async function addCard(userId: number, body: unknown): Promise<Card> {
  const data = readObject(body, 'Card');
  const card = parseCardInput(data);
  const makeDefault = data.isDefault === true;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    if (makeDefault) {
      await client.query('UPDATE payment_cards SET is_default = false WHERE user_id = $1 AND is_default', [userId]);
    }
    const result = await client.query(
      `INSERT INTO payment_cards (user_id, holder_name, brand, last4, exp_month, exp_year, is_default)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [userId, card.holderName, card.brand, card.last4, card.expMonth, card.expYear, makeDefault],
    );
    await client.query('COMMIT');
    return toCard(result.rows[0]);
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export async function deleteCard(userId: number, cardId: number): Promise<void> {
  const result = await pool.query('DELETE FROM payment_cards WHERE id = $1 AND user_id = $2', [cardId, userId]);
  if (result.rowCount === 0) {
    throw new HttpError(404, 'NOT_FOUND', 'Card not found.');
  }
}

export async function deleteAddress(userId: number, addressId: number): Promise<void> {
  const result = await pool.query('DELETE FROM addresses WHERE id = $1 AND user_id = $2', [addressId, userId]);
  if (result.rowCount === 0) {
    throw new HttpError(404, 'NOT_FOUND', 'Address not found.');
  }
}