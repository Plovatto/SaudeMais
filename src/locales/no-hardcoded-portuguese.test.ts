import { describe, expect, it } from 'vitest';

const sources = import.meta.glob<string>(
  [
    '../**/*.{ts,tsx}',
    '!../locales/**',
    '!../test/**',
    '!**/*.test.{ts,tsx}',
    '!../lib/api/schema.d.ts',
    '!../config/site.ts',
    '!../lib/i18n/language.ts',
  ],
  { query: '?raw', import: 'default', eager: true },
);

const PORTUGUESE = /[ãõçáéíóúâêôàÃÕÇÁÉÍÓÚÂÊÔÀ]/;

describe('translated sources', () => {
  it('cover the files of the translated scope', () => {
    expect(Object.keys(sources).length).toBeGreaterThan(300);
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
