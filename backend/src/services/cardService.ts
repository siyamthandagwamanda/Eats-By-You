import { HttpError } from '../middleware/errorHandler';
import { readObject, readText, readWhole } from './inputReaders';


export interface CardInput {
  holderName: string;
  brand: string;
  last4: string;
  expMonth: number;
  expYear: number;
}


function passesLuhn(digits: string): boolean {
  let sum = 0;
  let double = false;
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let digit = Number(digits[i]);
    if (double) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    double = !double;
  }
  return sum % 10 === 0;
}

function detectBrand(digits: string): string {
  if (/^4/.test(digits)) return 'Visa';
  if (/^(5[1-5]|2[2-7])/.test(digits)) return 'Mastercard';
  if (/^3[47]/.test(digits)) return 'Amex';
  return 'Card';
}

export function parseCardInput(value: unknown): CardInput {
  const card = readObject(value, 'Card');
  const holderName = readText(card.holderName, 'Name on card', 80);

  const digits = String(card.number ?? '').replace(/[\s-]/g, '');
  if (!/^\d{13,19}$/.test(digits) || !passesLuhn(digits)) {
    throw new HttpError(400, 'VALIDATION_ERROR', 'Enter a valid card number.');
  }

  const cvc = String(card.cvc ?? '');
  if (!/^\d{3,4}$/.test(cvc)) {
    throw new HttpError(400, 'VALIDATION_ERROR', 'Enter a valid CVC.');
  }

  const expMonth = readWhole(card.expMonth, 'Expiry month', 1, 12);
  const expYear = readWhole(card.expYear, 'Expiry year', 2000, 2100);


  const now = new Date();
  const expired =
    expYear < now.getFullYear() || (expYear === now.getFullYear() && expMonth < now.getMonth() + 1);
  if (expired) {
    throw new HttpError(400, 'VALIDATION_ERROR', 'This card has expired.');
  }

  return { holderName, brand: detectBrand(digits), last4: digits.slice(-4), expMonth, expYear };
}