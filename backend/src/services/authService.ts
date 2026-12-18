import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool } from '../config/pool';
import { env } from '../config/env';
import { HttpError } from '../middleware/errorHandler';
import { readEmail, readObject, readOptionalText, readPhone, readText } from './inputReaders';
import { parseCardInput } from './cardService';
import type { CardInput } from './cardService';

export type Role = 'customer' | 'admin';

export interface PublicUser {
  id: number;
  email: string;
  name: string;
  surname: string;
  phone: string;
  role: Role;
}

export interface AuthResult {
  token: string;
  user: PublicUser;
}

export interface AddressInput {
  street: string;
  suburb: string | null;
  city: string;
  postalCode: string;
}

export interface RegisterInput {
  email: string;
  password: string;
  name: string;
  surname: string;
  phone: string;
  address: AddressInput;
  card: CardInput;
}

export interface ProfileInput {
  email?: string;
  name?: string;
  surname?: string;
  phone?: string;
}

type UserRow = {
  id: string;
  email: string;
  name: string;
  surname: string;
  phone: string;
  role: Role;
  password_hash: string;
};

const BCRYPT_ROUNDS = 12;
const PASSWORD_MIN = 8;


const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', BCRYPT_ROUNDS);

function toPublicUser(row: UserRow): PublicUser {
  return {
    id: Number(row.id),
    email: row.email,
    name: row.name,
    surname: row.surname,
    phone: row.phone,
    role: row.role,
  };
}

function signToken(user: PublicUser): string {
  return jwt.sign({ role: user.role }, env.jwtSecret, {
    subject: String(user.id),
    expiresIn: env.jwtSecret as jwt.SignOptions['expiresIn'],
  });
}

export function verifyToken(token: string): { userId: number; role: Role } {
  try {
    const payload = jwt.verify(token, env.jwtSecret) as jwt.JwtPayload;
    const role = payload.role;
    if (typeof payload.sub !== 'string' || (role !== 'customer' && role !== 'admin')) {
      throw new Error('Token is missing details');
    }
    return { userId: Number(payload.sub), role };
  } catch {
    throw new HttpError(401, 'UNAUTHORIZED', 'Your session has ended. Please sign in again.');
  }
}

function readPassword(value: unknown): string {
  if (typeof value !== 'string' || value.length < PASSWORD_MIN || value.length > 72) {
    throw new HttpError(400, 'VALIDATION_ERROR', `Password must be ${PASSWORD_MIN} to 72 characters.`);
  }
  return value;
}

function parseAddress(value: unknown): AddressInput {
  const address = readObject(value, 'Address');
  return {
    street: readText(address.street, 'Street', 120),
    suburb: readOptionalText(address.suburb, 'Suburb', 80),
    city: readText(address.city, 'City', 80),
    postalCode: readText(address.postalCode, 'Postal code', 10),
  };
}


export function parseRegisterInput(body: unknown): RegisterInput {
  const data = readObject(body, 'Registration details');
  return {
    email: readEmail(data.email),
    password: readPassword(data.password),
    name: readText(data.name, 'Name', 60),
    surname: readText(data.surname, 'Surname', 60),
    phone: readPhone(data.phone),
    address: parseAddress(data.address),
    card: parseCardInput(data.card),
  };
}

export function parseLoginInput(body: unknown): { email: string; password: string } {
  const data = readObject(body, 'Sign-in details');
  if (typeof data.password !== 'string' || data.password === '') {
    throw new HttpError(400, 'VALIDATION_ERROR', 'Password is required.');
  }
  return { email: readEmail(data.email), password: data.password };
}

export function parseProfileInput(body: unknown): ProfileInput {
  const data = readObject(body, 'Profile details');
  const input: ProfileInput = {};
  if (data.email !== undefined) input.email = readEmail(data.email);
  if (data.name !== undefined) input.name = readText(data.name, 'Name', 60);
  if (data.surname !== undefined) input.surname = readText(data.surname, 'Surname', 60);
  if (data.phone !== undefined) input.phone = readPhone(data.phone);
  if (Object.keys(input).length === 0) {
    throw new HttpError(400, 'VALIDATION_ERROR', 'Nothing to update.');
  }
  return input;
}

function isUniqueViolation(error: unknown): boolean {
  return (error as { code?: string }).code === '23505';
}


export async function register(input: RegisterInput): Promise<AuthResult> {
  const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const userResult = await client.query<UserRow>(
      `INSERT INTO users (email, name, surname, phone, password_hash)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, email, name, surname, phone, role, password_hash`,
      [input.email, input.name, input.surname, input.phone, passwordHash],
    );
    const user = toPublicUser(userResult.rows[0]);

    await client.query(
      `INSERT INTO addresses (user_id, label, street, suburb, city, postal_code, is_default)
       VALUES ($1, 'Home', $2, $3, $4, $5, true)`,
      [user.id, input.address.street, input.address.suburb, input.address.city, input.address.postalCode],
    );

    await client.query(
      `INSERT INTO payment_cards (user_id, holder_name, brand, last4, exp_month, exp_year, is_default)
       VALUES ($1, $2, $3, $4, $5, $6, true)`,
      [user.id, input.card.holderName, input.card.brand, input.card.last4, input.card.expMonth, input.card.expYear],
    );

    await client.query('COMMIT');
    return { token: signToken(user), user };
  } catch (error) {
    await client.query('ROLLBACK');
    if (isUniqueViolation(error)) {
      throw new HttpError(409, 'EMAIL_TAKEN', 'An account with this email already exists.');
    }
    throw error;
  } finally {
    client.release();
  }
}

export async function login(email: string, password: string, requiredRole?: Role): Promise<AuthResult> {
  const result = await pool.query<UserRow>(
    'SELECT id, email, name, surname, phone, role, password_hash FROM users WHERE email = $1',
    [email],
  );
  const row = result.rows[0];

  const passwordMatches = await bcrypt.compare(password, row?.password_hash ?? DUMMY_HASH);
  if (row === undefined || !passwordMatches) {
    throw new HttpError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.');
  }

  const user = toPublicUser(row);
  if (requiredRole !== undefined && user.role !== requiredRole) {
    throw new HttpError(403, 'FORBIDDEN', 'This account does not have admin access.');
  }

  return { token: signToken(user), user };
}

export async function getUser(userId: number): Promise<PublicUser> {
  const result = await pool.query<UserRow>(
    'SELECT id, email, name, surname, phone, role, password_hash FROM users WHERE id = $1',
    [userId],
  );
  if (result.rows.length === 0) {
    throw new HttpError(404, 'NOT_FOUND', 'Account not found.');
  }
  return toPublicUser(result.rows[0]);
}

export async function updateProfile(userId: number, input: ProfileInput): Promise<PublicUser> {
  try {
    const result = await pool.query<UserRow>(
      `UPDATE users
          SET email   = COALESCE($2, email),
              name    = COALESCE($3, name),
              surname = COALESCE($4, surname),
              phone   = COALESCE($5, phone)
        WHERE id = $1
        RETURNING id, email, name, surname, phone, role, password_hash`,
      [userId, input.email ?? null, input.name ?? null, input.surname ?? null, input.phone ?? null],
    );
    if (result.rows.length === 0) {
      throw new HttpError(404, 'NOT_FOUND', 'Account not found.');
    }
    return toPublicUser(result.rows[0]);
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new HttpError(409, 'EMAIL_TAKEN', 'An account with this email already exists.');
    }
    throw error;
  }
}

export async function createAdmin(email: string, name: string, surname: string, password: string): Promise<void> {
  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  await pool.query(
    `INSERT INTO users (email, name, surname, phone, password_hash, role)
     VALUES ($1, $2, $3, '0000000000', $4, 'admin')
     ON CONFLICT (email) DO UPDATE SET role = 'admin', password_hash = EXCLUDED.password_hash`,
    [email.toLowerCase(), name, surname, passwordHash],
  );
}