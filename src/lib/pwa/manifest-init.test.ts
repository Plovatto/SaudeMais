import { describe, expect, it } from 'vitest';
import manifestInit from '../../../public/manifest-init.js?raw';
import { resolvePreferredLanguage } from '../i18n/language';

function runManifestInit(languages: string[]): string | null {
  document.head.innerHTML = '<link rel="manifest" href="/en/site.webmanifest" />';
  const run = new Function('navigator', 'document', manifestInit) as (...globals: unknown[]) => void;
  run({ languages, language: languages[0] }, document);
  return document.querySelector('link[rel="manifest"]')?.getAttribute('href') ?? null;
}

describe('manifest-init script', () => {
  it.each([
    [['pt-BR'], '/site.webmanifest'],
    [['pt'], '/site.webmanifest'],
    [['pt-PT', 'en-US'], '/site.webmanifest'],
    [['en-US'], '/en/site.webmanifest'],
    [['fr-FR', 'pt-BR'], '/site.webmanifest'],
    [['en-US', 'pt-BR'], '/en/site.webmanifest'],
    [['fr-FR', 'de'], '/en/site.webmanifest'],
  ])('picks the manifest for %j', (languages, href) => {
    expect(runManifestInit(languages)).toBe(href);
  });

  it('agrees with the language the app starts in', () => {
    for (const languages of [['pt-BR'], ['en'], ['fr', 'pt'], ['es', 'it'], ['en-GB', 'pt-BR']]) {
      const portuguese = resolvePreferredLanguage(null, languages) === 'pt';
      const expected = portuguese ? '/site.webmanifest' : '/en/site.webmanifest';
      expect(runManifestInit(languages)).toBe(expected);
    }
  });
});
