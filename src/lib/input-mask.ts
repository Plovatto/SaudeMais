import { caretAfterDigits } from './cpf';

export function maskInput(
  input: HTMLInputElement,
  digitsOf: (value: string) => string,
  format: (value: string) => string,
) {
  const typed = digitsOf(input.value.slice(0, input.selectionStart ?? input.value.length)).length;
  input.value = format(input.value);
  const caret = caretAfterDigits(input.value, typed);
  input.setSelectionRange(caret, caret);
}
