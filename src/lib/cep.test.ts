import { describe, expect, it } from 'vitest';
import { cepDigits, formatCep, isCompleteCep } from './cep';

describe('cep', () => {
  it.each([
    ['', ''],
    ['0', '0'],
    ['01310', '01310'],
    ['013101', '01310-1'],
    ['01310100', '01310-100'],
    ['01310-100999', '01310-100'],
    ['ab01310x100', '01310-100'],
  ])('formats %s as %s while typing', (typed, shown) => {
    expect(formatCep(typed)).toBe(shown);
  });

  it('keeps at most 8 digits', () => {
    expect(cepDigits('01310-100 9')).toBe('01310100');
  });

  it.each([
    ['01310-100', true],
    ['01310100', true],
    ['01310-10', false],
    ['', false],
  ])('tells whether %s is complete', (cep, complete) => {
    expect(isCompleteCep(cep)).toBe(complete);
  });
});
