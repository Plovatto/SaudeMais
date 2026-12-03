import { waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { changeLanguage, chooseLanguage, currentLanguage } from './i18n';
import { LANGUAGE_CHOICE_KEY } from './language-storage';

afterEach(() => {
  localStorage.clear();
});

describe('changeLanguage', () => {
  it('ends on the last requested language when switching quickly', async () => {
    await Promise.all([changeLanguage('en'), changeLanguage('pt')]);

    expect(currentLanguage()).toBe('pt');
    expect(document.documentElement.lang).toBe('pt-BR');
  });

  it('applies the latest of several overlapping requests', async () => {
    await Promise.all([changeLanguage('en'), changeLanguage('pt'), changeLanguage('en')]);

    expect(currentLanguage()).toBe('en');
  });

  it('does not store an automatic change as a choice', async () => {
    await changeLanguage('en');

    expect(currentLanguage()).toBe('en');
    expect(localStorage.getItem(LANGUAGE_CHOICE_KEY)).toBeNull();
    expect(localStorage.getItem('saudemais:v1:language')).toBeNull();
  });
});

describe('chooseLanguage', () => {
  it('ends on the last chosen language when switching quickly and keeps it as the choice', async () => {
    await Promise.all([chooseLanguage('en'), chooseLanguage('pt')]);

    expect(currentLanguage()).toBe('pt');
    expect(document.documentElement.lang).toBe('pt-BR');
    expect(localStorage.getItem(LANGUAGE_CHOICE_KEY)).toBe('pt');
  });

  it('stores the choice even when the language does not change', async () => {
    await chooseLanguage('pt');

    expect(currentLanguage()).toBe('pt');
    expect(localStorage.getItem(LANGUAGE_CHOICE_KEY)).toBe('pt');
  });

  it('applies the latest of several overlapping choices', async () => {
    await Promise.all([chooseLanguage('en'), chooseLanguage('pt'), chooseLanguage('en')]);

    expect(currentLanguage()).toBe('en');
    expect(localStorage.getItem(LANGUAGE_CHOICE_KEY)).toBe('en');
  });
});

describe('language chosen in another tab', () => {
  it('follows the stored choice without storing it again', async () => {
    window.dispatchEvent(new StorageEvent('storage', { key: LANGUAGE_CHOICE_KEY, newValue: 'en' }));

    await waitFor(() => expect(currentLanguage()).toBe('en'));
    expect(document.documentElement.lang).toBe('en');
    expect(localStorage.getItem(LANGUAGE_CHOICE_KEY)).toBeNull();
  });

  it('ignores other keys, the old key and unknown languages', async () => {
    window.dispatchEvent(new StorageEvent('storage', { key: 'other', newValue: 'en' }));
    window.dispatchEvent(new StorageEvent('storage', { key: 'saudemais:v1:language', newValue: 'en' }));
    window.dispatchEvent(new StorageEvent('storage', { key: LANGUAGE_CHOICE_KEY, newValue: 'fr' }));
    await Promise.resolve();

    expect(currentLanguage()).toBe('pt');
  });
});
