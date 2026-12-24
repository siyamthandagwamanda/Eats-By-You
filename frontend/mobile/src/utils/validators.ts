
export function required(value: string, name: string): string | null {
  return value.trim() === '' ? `${name} is required.` : null;
}

export function email(value: string): string | null {
  if (value.trim() === '') return 'Email is required.';
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) ? null : 'Enter a valid email address.';
}

export function password(value: string): string | null {
  if (value.length < 8) return 'Password must be at least 8 characters.';
  if (value.length > 72) return 'Password must be 72 characters or fewer.';
  return null;
}

export function confirmPassword(value: string, original: string): string | null {
  return value === original ? null : 'Passwords do not match.';
}


export function phone(value: string): string | null {
  const digits = value.replace(/\s/g, '');
  if (digits === '') return 'Contact number is required.';
  return /^(0\d{9}|\+27\d{9})$/.test(digits) ? null : 'Enter a valid contact number, e.g. 082 123 4567.';
}

export function postalCode(value: string): string | null {
  if (value.trim() === '') return 'Postal code is required.';
  return /^\d{4}$/.test(value.trim()) ? null : 'Postal code must be 4 digits.';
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

export function cardNumber(value: string): string | null {
  const digits = value.replace(/[\s-]/g, '');
  if (digits === '') return 'Card number is required.';
  return /^\d{13,19}$/.test(digits) && passesLuhn(digits) ? null : 'Enter a valid card number.';
}

export function cvc(value: string): string | null {
  return /^\d{3,4}$/.test(value) ? null : 'CVC must be 3 or 4 digits.';
}


export function parseExpiry(value: string): { month: number; year: number } | string {
  const match = /^(\d{2})\s*\/\s*(\d{2})$/.exec(value.trim());
  if (!match) return 'Use MM/YY, e.g. 08/28.';
  const month = Number(match[1]);
  const year = 2000 + Number(match[2]);
  if (month < 1 || month > 12) return 'Month must be 01 to 12.';
  const now = new Date();
  if (year < now.getFullYear() || (year === now.getFullYear() && month < now.getMonth() + 1)) {
    return 'This card has expired.';
  }
  return { month, year };
}


export function collectErrors(checks: Record<string, string | null>): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const [field, message] of Object.entries(checks)) {
    if (message) errors[field] = message;
  }
  return errors;
}