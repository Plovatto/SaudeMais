import { afterEach, describe, expect, it } from 'vitest';
import { i18n } from './i18n';
import { specialtyLabel, specialtyNames } from './specialty-names';

afterEach(async () => {
  await i18n.changeLanguage('pt');
});

describe('specialtyNames', () => {
  const list = [
    { name: 'Cardiologia', rqe: '4521' },
    { name: 'Clínica Geral', rqe: null },
    { name: 'Pediatria' },
  ];

  it('joins the names in the order given, in the current language', async () => {
    expect(specialtyNames(list.slice(0, 1))).toBe('Cardiologia');
    expect(specialtyNames(list)).toBe('Cardiologia, Clínica Geral e Pediatria');
    await i18n.changeLanguage('en');
    expect(specialtyNames(list.slice(0, 2))).toBe('Cardiologia and Clínica Geral');
  });

  it('adds the RQE next to the specialty only when asked and when there is one', () => {
    expect(specialtyLabel(list[0] ?? { name: '' })).toBe('Cardiologia (RQE 4521)');
    expect(specialtyLabel({ name: 'Pediatria', rqe: null })).toBe('Pediatria');
    expect(specialtyNames(list.slice(0, 2), true)).toBe('Cardiologia (RQE 4521) e Clínica Geral');
  });
});
