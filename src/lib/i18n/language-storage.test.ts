import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  detectLanguage,
  LANGUAGE_CHOICE_KEY,
  storedLanguageChoice,
  storeLanguageChoice,
  systemLanguage,
} from './language-storage';

const GOOGLEBOT = 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)';

const systemIs = (...languages: string[]) =>
  vi.spyOn(window.navigator, 'languages', 'get').mockReturnValue(languages);

const userAgentIs = (userAgent: string) =>
  vi.spyOn(window.navigator, 'userAgent', 'get').mockReturnValue(userAgent);

const visit = (path: string) => window.history.replaceState(null, '', path);

afterEach(() => {
  localStorage.clear();
  visit('/');
  vi.restoreAllMocks();
});

describe('storedLanguageChoice', () => {
  it('reads only the manual choice, ignoring the system language, unknown values and the old key', () => {
    systemIs('en-US');
    expect(storedLanguageChoice()).toBeUndefined();

    localStorage.setItem('saudemais:v1:language', 'en');
    expect(storedLanguageChoice()).toBeUndefined();

    localStorage.setItem(LANGUAGE_CHOICE_KEY, 'fr');
    expect(storedLanguageChoice()).toBeUndefined();

    storeLanguageChoice('en');
    expect(storedLanguageChoice()).toBe('en');
  });

  it('survives storage that rejects reads and writes', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('denied');
    });

    expect(storedLanguageChoice()).toBeUndefined();
    expect(() => storeLanguageChoice('en')).not.toThrow();
  });
});

describe('systemLanguage', () => {
  it('takes the first supported language of the system and falls back to English', () => {
    systemIs('fr-FR', 'pt-BR', 'en');
    expect(systemLanguage()).toBe('pt');

    systemIs('en-GB');
    expect(systemLanguage()).toBe('en');

    systemIs('fr-FR', 'de');
    expect(systemLanguage()).toBe('en');
  });
});

describe('detectLanguage', () => {
  it('follows the system language at the bare root', () => {
    systemIs('en-US');
    expect(detectLanguage()).toBe('en');

    systemIs('pt-BR');
    expect(detectLanguage()).toBe('pt');
  });

  it('follows the system language on addresses without a language', () => {
    systemIs('en-US');
    visit('/nowhere');

    expect(detectLanguage()).toBe('en');
  });

  it('lets the system language win over the language of the address', () => {
    systemIs('pt-BR');
    visit('/en/login');
    expect(detectLanguage()).toBe('pt');

    systemIs('en-US');
    visit('/login');
    expect(detectLanguage()).toBe('en');
  });

  it('lets the manual choice win over the system language and the address', () => {
    systemIs('en-US');
    storeLanguageChoice('pt');
    expect(detectLanguage()).toBe('pt');

    systemIs('pt-BR');
    storeLanguageChoice('en');
    visit('/login');
    expect(detectLanguage()).toBe('en');
  });

  it('keeps the language of the address for crawlers', () => {
    userAgentIs(GOOGLEBOT);
    systemIs('en-US');
    storeLanguageChoice('en');

    visit('/login');
    expect(detectLanguage()).toBe('pt');

    visit('/');
    expect(detectLanguage()).toBe('pt');

    systemIs('pt-BR');
    storeLanguageChoice('pt');
    visit('/en/login');
    expect(detectLanguage()).toBe('en');
  });
});
