import { waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { changeLanguage, currentLanguage } from './i18n';
import { LANGUAGE_STORAGE_KEY } from './language-storage';

afterEach(() => {
  localStorage.clear();
});

describe('changeLanguage', () => {
  it('ends on the last requested language when switching quickly', async () => {
    await Promise.all([changeLanguage('en'), changeLanguage('pt')]);

    expect(currentLanguage()).toBe('pt');
    expect(document.documentElement.lang).toBe('pt-BR');
    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('pt');
  });

  it('applies the latest of several overlapping requests', async () => {
    await Promise.all([changeLanguage('en'), changeLanguage('pt'), changeLanguage('en')]);

    expect(currentLanguage()).toBe('en');
    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('en');
  });
});

describe('language chosen in another tab', () => {
  it('follows the stored language without storing it again', async () => {
    window.dispatchEvent(new StorageEvent('storage', { key: LANGUAGE_STORAGE_KEY, newValue: 'en' }));

    await waitFor(() => expect(currentLanguage()).toBe('en'));
    expect(document.documentElement.lang).toBe('en');
    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBeNull();
  });

  it('ignores other keys and unknown languages', async () => {
    window.dispatchEvent(new StorageEvent('storage', { key: 'other', newValue: 'en' }));
    window.dispatchEvent(new StorageEvent('storage', { key: LANGUAGE_STORAGE_KEY, newValue: 'fr' }));
    await Promise.resolve();

    expect(currentLanguage()).toBe('pt');
  });
});
