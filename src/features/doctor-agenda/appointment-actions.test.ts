import { describe, expect, it } from 'vitest';
import { appointment } from '@/test/doctor-fixtures';
import { availableActions, canOpenChart } from './appointment-actions';

const NOW = Date.parse('2030-01-10T12:00:00.000Z');
const DAY = 86_400_000;
const at = (offset: number) => new Date(NOW + offset).toISOString();

describe('canOpenChart', () => {
  it('opens the chart for a request that has not started yet', () => {
    expect(canOpenChart(appointment('a1', { status: 'pending', startsAt: at(DAY) }), NOW)).toBe(true);
    expect(canOpenChart(appointment('a1', { status: 'pending', startsAt: at(-DAY) }), NOW)).toBe(false);
  });

  it('opens the chart for confirmed or completed appointments up to 30 days old', () => {
    expect(canOpenChart(appointment('a1', { status: 'confirmed', startsAt: at(5 * DAY) }), NOW)).toBe(true);
    expect(canOpenChart(appointment('a1', { status: 'completed', startsAt: at(-30 * DAY) }), NOW)).toBe(true);
    expect(canOpenChart(appointment('a1', { status: 'completed', startsAt: at(-31 * DAY) }), NOW)).toBe(
      false,
    );
  });

  it('keeps the chart closed for cancelled appointments and no-shows', () => {
    expect(canOpenChart(appointment('a1', { status: 'cancelled', startsAt: at(DAY) }), NOW)).toBe(false);
    expect(canOpenChart(appointment('a1', { status: 'no_show', startsAt: at(-DAY) }), NOW)).toBe(false);
  });

  it('counts the chart link as an available action', () => {
    expect(availableActions(appointment('a1', { status: 'confirmed', startsAt: at(DAY) }))).toMatchObject({
      chartable: true,
      any: true,
    });
  });
});
