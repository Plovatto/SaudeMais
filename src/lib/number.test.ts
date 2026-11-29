import { afterEach, describe, expect, it } from 'vitest';
import { i18n } from '@lib/i18n';
import { formatAverage, formatCount, formatMeasurement, formatPercent } from './number';

describe('numbers', () => {
  afterEach(async () => {
    await i18n.changeLanguage('pt');
  });

  it('formats with the Brazilian locale by default', () => {
    expect(formatCount(12345)).toBe('12.345');
    expect(formatPercent(0.125)).toBe('12,5%');
    expect(formatMeasurement(1.25)).toBe('1,25');
    expect(formatAverage(2.46)).toBe('2,5');
  });

  it('follows the active language', async () => {
    await i18n.changeLanguage('en');
    expect(formatCount(12345)).toBe('12,345');
    expect(formatPercent(0.125)).toBe('12.5%');
    expect(formatMeasurement(1.25)).toBe('1.25');
    expect(formatAverage(2.46)).toBe('2.5');
  });
});
