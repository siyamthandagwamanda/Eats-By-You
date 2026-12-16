import { HttpError } from '../middleware/errorHandler';

function invalid(message: string): HttpError {
  return new HttpError(400, 'VALIDATION_ERROR', message);
}

export function readText(value: unknown, name: string, maxLength: number): string {
  if (typeof value !== 'string' || value.trim() === '' || value.trim().length > maxLength) {
    throw invalid(`${name} is required (up to ${maxLength} characters).`);
  }
  return value.trim();
}

export function readOptionalText(value: unknown, name: string, maxLength: number): string | null {
  if (value === undefined || value === null || value === '') {
    return null;
  }
  return readText(value, name, maxLength);
}

export function readWhole(value: unknown, name: string, min: number, max: number): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min || value > max) {
    throw invalid(`${name} must be a whole number from ${min} to ${max}.`);
  }
  return value;
}

export function readChoice(value: unknown, name: string, choices: string[]): string {
  if (typeof value !== 'string' || !choices.includes(value)) {
    throw invalid(`${name} must be one of: ${choices.join(', ')}.`);
  }
  return value;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function readEmail(value: unknown): string {
  const email = readText(value, 'Email', 254).toLowerCase();
  if (!EMAIL_PATTERN.test(email)) {
    throw invalid('Enter a valid email address.');
  }
  return email;
}


const PHONE_PATTERN = /^(0\d{9}|\+27\d{9})$/;

export function readPhone(value: unknown): string {
  const phone = readText(value, 'Contact number', 20).replace(/\s/g, '');
  if (!PHONE_PATTERN.test(phone)) {
    throw invalid('Enter a valid contact number, e.g. 0821234567.');
  }
  return phone;
}

export function readObject(value: unknown, name: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw invalid(`${name} is required.`);
  }
  return value as Record<string, unknown>;
}