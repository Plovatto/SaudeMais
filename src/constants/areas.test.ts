import { describe, expect, it } from 'vitest';
import { areas, navDirection, type Area } from './areas';

const page = (area: Area, path: string) => {
  const found = area.pages.find((candidate) => candidate.path === path);
  if (!found) throw new Error(`missing page ${path}`);
  return found;
};

describe('navDirection', () => {
  const patient = areas.patient;

  it('moves forward into a detail and back out of it', () => {
    const list = page(patient, 'agendamentos');
    const result = page(patient, 'exames/:id/resultado');
    expect(navDirection(list, result)).toBe('forward');
    expect(navDirection(result, list)).toBe('back');
    expect(navDirection(page(areas.doctor, 'agenda'), page(areas.doctor, 'pacientes/:id/*'))).toBe('forward');
  });

  it('moves forward into a flow and back when it ends', () => {
    const home = page(patient, '');
    const reschedule = page(patient, 'consultas/:id/reagendar');
    expect(navDirection(page(patient, 'agendamentos'), reschedule)).toBe('forward');
    expect(navDirection(reschedule, home)).toBe('back');
  });

  it('keeps a plain change between menu sections and repeated pages', () => {
    const home = page(patient, '');
    const bookings = page(patient, 'agendamentos');
    expect(navDirection(home, bookings)).toBeUndefined();
    expect(navDirection(bookings, home)).toBeUndefined();
    expect(navDirection(bookings, bookings)).toBeUndefined();
    expect(navDirection(undefined, bookings)).toBeUndefined();
  });
});
