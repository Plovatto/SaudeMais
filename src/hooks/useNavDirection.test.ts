import { renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { areas, pageDepth } from '@constants/areas';
import { navDirection, useNavDirection } from './useNavDirection';

describe('pageDepth', () => {
  it.each([
    ['/medico', 0],
    ['/medico/agenda', 0],
    ['/medico/pacientes/42/exames', 1],
    ['/medico/perfil', 1],
  ])('puts %s at depth %i', (pathname, depth) => {
    expect(pageDepth(areas.doctor, pathname)).toBe(depth);
  });

  it('keeps menu pages on the same level even when they name a parent', () => {
    expect(pageDepth(areas.admin, '/admin/usuarios')).toBe(0);
  });
});

describe('navDirection', () => {
  it.each([
    [0, 1, 'forward'],
    [1, 0, 'back'],
    [0, 0, 'lateral'],
  ] as const)('goes from depth %i to %i as %s', (from, to, direction) => {
    expect(navDirection(from, to)).toBe(direction);
  });
});

describe('useNavDirection', () => {
  afterEach(() => {
    delete document.documentElement.dataset.nav;
  });

  it('marks the document with the direction of each page change', () => {
    const { rerender } = renderHook(({ page, depth }) => useNavDirection(page, depth), {
      initialProps: { page: 'agenda', depth: 0 },
    });
    expect(document.documentElement.dataset.nav).toBe('lateral');

    rerender({ page: 'pacientes/:id/exames', depth: 1 });
    expect(document.documentElement.dataset.nav).toBe('forward');

    rerender({ page: 'agenda', depth: 0 });
    expect(document.documentElement.dataset.nav).toBe('back');
  });
});
