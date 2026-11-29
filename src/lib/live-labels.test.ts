import { afterEach, describe, expect, it } from 'vitest';
import { visitTypeLabels } from '@constants/visit-types';
import { WEEKDAY_SHORT_NAMES, WEEKDAYS } from '@constants/weekdays';
import { i18n } from '@lib/i18n';
import { liveLabels } from './live-labels';

describe('live labels', () => {
  afterEach(async () => {
    await i18n.changeLanguage('pt');
  });

  it('reads each label when it is accessed and keeps the object frozen', () => {
    let suffix = 'a';
    const labels = liveLabels({}, ['one', 'two'] as const, (key) => `${key}-${suffix}`);
    expect(labels.one).toBe('one-a');
    suffix = 'b';
    expect({ ...labels }).toEqual({ one: 'one-b', two: 'two-b' });
    expect(Object.isFrozen(labels)).toBe(true);
  });

  it('follows the active language in the weekday and visit type labels', async () => {
    expect([...WEEKDAYS]).toEqual([
      'Domingo',
      'Segunda-feira',
      'Terça-feira',
      'Quarta-feira',
      'Quinta-feira',
      'Sexta-feira',
      'Sábado',
    ]);
    expect(WEEKDAY_SHORT_NAMES.map((name) => name)).toEqual([
      'domingo',
      'segunda',
      'terça',
      'quarta',
      'quinta',
      'sexta',
      'sábado',
    ]);
    expect(visitTypeLabels.follow_up).toBe('Retorno');

    await i18n.changeLanguage('en');
    expect(WEEKDAYS[1]).toBe('Monday');
    expect(WEEKDAYS).toHaveLength(7);
    expect(WEEKDAY_SHORT_NAMES[6]).toBe('Saturday');
    expect(visitTypeLabels.follow_up).toBe('Follow-up');
  });
});
