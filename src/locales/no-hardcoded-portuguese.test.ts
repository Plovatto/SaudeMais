import { describe, expect, it } from 'vitest';

const sources = import.meta.glob<string>(
  [
    '../features/auth/**/*.{ts,tsx}',
    '../features/errors/**/*.{ts,tsx}',
    '../components/layout/**/*.{ts,tsx}',
    '../components/ui/**/*.{ts,tsx}',
    '../components/forms/**/*.{ts,tsx}',
    '../hooks/**/*.{ts,tsx}',
    '../lib/validation/**/*.ts',
    '../lib/form-errors.ts',
    '../lib/time-of-day.ts',
    '../lib/day-periods.ts',
    '../lib/initials.ts',
    '../lib/phone.ts',
    '../lib/seo.ts',
    '../constants/areas.ts',
    '../constants/roles.ts',
    '../constants/example-accounts.ts',
    '../constants/ufs.ts',
    '../app/routes.ts',
    '!**/*.test.{ts,tsx}',
  ],
  { query: '?raw', import: 'default', eager: true },
);

const PORTUGUESE = /[ãõçáéíóúâêôàÃÕÇÁÉÍÓÚÂÊÔÀ]/;

describe('translated sources', () => {
  it('cover the files of the translated scope', () => {
    expect(Object.keys(sources).length).toBeGreaterThan(50);
  });

  it('keep Portuguese text in the locale files', () => {
    const offenders = Object.entries(sources).flatMap(([path, source]) =>
      source
        .split('\n')
        .flatMap((line, index) => (PORTUGUESE.test(line) ? [`${path}:${index + 1}: ${line.trim()}`] : [])),
    );
    expect(offenders).toEqual([]);
  });
});
