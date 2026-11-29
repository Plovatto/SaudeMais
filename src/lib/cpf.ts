export const CPF_LENGTH = 11;

export const cpfDigits = (value: string) => value.replace(/\D/g, '').slice(0, CPF_LENGTH);

function checkDigit(digits: string, length: number): number {
  let sum = 0;
  for (let index = 0; index < length; index += 1) sum += Number(digits[index]) * (length + 1 - index);
  const rest = (sum * 10) % 11;
  return rest === 10 ? 0 : rest;
}

export function isValidCpf(value: string): boolean {
  const digits = value.replace(/\D/g, '');
  if (digits.length !== CPF_LENGTH || /^(\d)\1{10}$/.test(digits)) return false;
  return withCheckDigits(digits.slice(0, 9)) === digits;
}

export function withCheckDigits(base: string): string {
  const first = `${base}${checkDigit(base, 9)}`;
  return `${first}${checkDigit(first, 10)}`;
}

export function formatCpf(value: string): string {
  const digits = cpfDigits(value);
  const groups = [digits.slice(0, 3), digits.slice(3, 6), digits.slice(6, 9)].filter(Boolean).join('.');
  return digits.length > 9 ? `${groups}-${digits.slice(9)}` : groups;
}

export function caretAfterDigits(formatted: string, digits: number): number {
  if (digits === 0) return 0;
  let seen = 0;
  for (let index = 0; index < formatted.length; index += 1) {
    if (/\d/.test(formatted.charAt(index))) seen += 1;
    if (seen === digits) return index + 1;
  }
  return formatted.length;
}
