import { describe, expect, it } from 'vitest';
import { caretAfterDigits, cpfDigits, formatCpf, isValidCpf } from './cpf';

describe('cpf', () => {
  it.each([
    ['', ''],
    ['5', '5'],
    ['529', '529'],
    ['5299', '529.9'],
    ['529982', '529.982'],
    ['5299822', '529.982.2'],
    ['529982247', '529.982.247'],
    ['5299822472', '529.982.247-2'],
    ['52998224725', '529.982.247-25'],
    ['529.982.247-25999', '529.982.247-25'],
    ['abc529x982', '529.982'],
  ])('formats %s as %s while typing', (typed, shown) => {
    expect(formatCpf(typed)).toBe(shown);
  });

  it('keeps at most 11 digits', () => {
    expect(cpfDigits('529.982.247-25 1')).toBe('52998224725');
  });

  it.each(['529.982.247-25', '52998224725', '111.444.777-35'])('accepts %s', (cpf) => {
    expect(isValidCpf(cpf)).toBe(true);
  });

  it.each(['529.982.247-24', '111.111.111-11', '529.982.247', ''])('refuses %s', (cpf) => {
    expect(isValidCpf(cpf)).toBe(false);
  });

  it.each([
    [0, 0],
    [3, 3],
    [4, 5],
    [9, 11],
    [11, 14],
  ])('puts the caret after %i digits at %i', (digits, caret) => {
    expect(caretAfterDigits('529.982.247-25', digits)).toBe(caret);
  });
});
