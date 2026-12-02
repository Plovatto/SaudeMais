export const CEP_LENGTH = 8;

export const cepDigits = (value: string) => value.replace(/\D/g, '').slice(0, CEP_LENGTH);

export const isCompleteCep = (value: string) => cepDigits(value).length === CEP_LENGTH;

export function formatCep(value: string): string {
  const digits = cepDigits(value);
  return digits.length > 5 ? `${digits.slice(0, 5)}-${digits.slice(5)}` : digits;
}
