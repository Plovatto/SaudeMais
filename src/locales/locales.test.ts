import { describe, expect, it } from 'vitest';

type Translations = { [key: string]: string | Translations };

const files = import.meta.glob<Translations>('./*/*.json', { eager: true, import: 'default' });

function flatten(translations: Translations, prefix = ''): Map<string, string> {
  return new Map(
    Object.entries(translations).flatMap(([key, value]) =>
      typeof value === 'string'
        ? [[`${prefix}${key}`, value] as const]
        : [...flatten(value, `${prefix}${key}.`)],
    ),
  );
}

const placeholders = (text: string) =>
  (text.match(/\{\{\s*[\w.]+\s*\}\}/g) ?? []).map((match) => match.replace(/\s/g, '')).sort();

const namespaces = (language: string) =>
  Object.keys(files)
    .filter((path) => path.startsWith(`./${language}/`))
    .map((path) => path.slice(language.length + 3, -'.json'.length))
    .sort();

describe('translations', () => {
  it('have the same namespaces in Portuguese and English', () => {
    expect(namespaces('pt').length).toBeGreaterThan(0);
    expect(namespaces('en')).toEqual(namespaces('pt'));
  });

  describe.each(namespaces('pt'))('%s', (namespace) => {
    const pt = flatten(files[`./pt/${namespace}.json`] ?? {});
    const en = flatten(files[`./en/${namespace}.json`] ?? {});

    it('have the same keys in both languages', () => {
      expect([...en.keys()].sort()).toEqual([...pt.keys()].sort());
    });

    it('never leave a text empty and keep the same placeholders', () => {
      for (const [key, ptText] of pt) {
        const enText = en.get(key) ?? '';
        expect(ptText.trim(), key).not.toBe('');
        expect(enText.trim(), key).not.toBe('');
        expect(placeholders(enText), key).toEqual(placeholders(ptText));
      }
    });
  });
});
