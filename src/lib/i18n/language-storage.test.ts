import { afterEach, describe, expect, it, vi } from 'vitest';
import { detectLanguage, LANGUAGE_STORAGE_KEY, storedLanguagePreference } from './language-storage';

afterEach(() => {
  localStorage.clear();
  window.history.replaceState(null, '', '/');
  vi.restoreAllMocks();
});

describe('storedLanguagePreference', () => {
  it('ignores the system language and unknown values', () => {
    vi.spyOn(window.navigator, 'languages', 'get').mockReturnValue(['en-US']);
    expect(storedLanguagePreference()).toBeUndefined();

    localStorage.setItem(LANGUAGE_STORAGE_KEY, 'fr');
    expect(storedLanguagePreference()).toBeUndefined();

    localStorage.setItem(LANGUAGE_STORAGE_KEY, 'en');
    expect(storedLanguagePreference()).toBe('en');
  });
});

describe('detectLanguage at the bare root', () => {
  it('stays Portuguese from the system language alone and follows a stored preference', () => {
    vi.spyOn(window.navigator, 'languages', 'get').mockReturnValue(['en-US']);
    expect(detectLanguage()).toBe('pt');

    localStorage.setItem(LANGUAGE_STORAGE_KEY, 'en');
    expect(detectLanguage()).toBe('en');
  });

  it('still uses the system language on other addresses without a language', () => {
    vi.spyOn(window.navigator, 'languages', 'get').mockReturnValue(['en-US']);
    window.history.replaceState(null, '', '/nowhere');

    expect(detectLanguage()).toBe('en');
  });
});
