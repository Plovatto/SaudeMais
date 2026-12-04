import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import themeInit from '../../public/theme-init.js?raw';
import {
  applyTheme,
  followSystemTheme,
  getThemePreference,
  resolveTheme,
  setThemePreference,
  subscribeThemePreference,
  THEME_STORAGE_KEY,
} from './theme';

function mockSystemDark(dark: boolean) {
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({ matches: dark && query.includes('dark'), media: query })),
  );
}

beforeEach(() => {
  localStorage.clear();
  mockSystemDark(false);
  setThemePreference('light');
  delete document.documentElement.dataset.theme;
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('getThemePreference', () => {
  it('starts in the light theme when nothing was chosen', () => {
    mockSystemDark(true);
    expect(getThemePreference()).toBe('light');
  });

  it('returns the stored choice', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'dark');
    expect(getThemePreference()).toBe('dark');
  });

  it('ignores invalid values', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'purple');
    expect(getThemePreference()).toBe('light');
  });

  it('falls back to the light theme when storage is blocked', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    expect(getThemePreference()).toBe('light');
  });
});

describe('resolveTheme', () => {
  it('uses the system setting for "system"', () => {
    mockSystemDark(true);
    expect(resolveTheme('system')).toBe('dark');
    mockSystemDark(false);
    expect(resolveTheme('system')).toBe('light');
  });

  it('keeps an explicit choice regardless of the system', () => {
    mockSystemDark(true);
    expect(resolveTheme('light')).toBe('light');
  });
});

describe('applyTheme and setThemePreference', () => {
  it('sets the theme on the root element and the color scheme for native controls', () => {
    applyTheme('dark');

    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(document.documentElement.style.colorScheme).toBe('dark');
  });

  it('stores the choice and applies it', () => {
    setThemePreference('dark');

    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');
  });

  it('remembers the system choice', () => {
    mockSystemDark(true);

    setThemePreference('system');

    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('system');
    expect(document.documentElement.dataset.theme).toBe('dark');
  });

  it('forgets the stored choice when going back to the light default', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'dark');

    setThemePreference('light');

    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBeNull();
    expect(document.documentElement.dataset.theme).toBe('light');
  });

  it('still applies the theme when storage is blocked', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });

    setThemePreference('dark');

    expect(document.documentElement.dataset.theme).toBe('dark');
  });

  it('remembers the choice for this page when storage rejects writes', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    const onChange = vi.fn();
    const unsubscribe = subscribeThemePreference(onChange);

    setThemePreference('dark');

    expect(getThemePreference()).toBe('dark');
    expect(onChange).toHaveBeenCalledOnce();
    unsubscribe();
  });
});

describe('followSystemTheme', () => {
  function mockChangingSystem() {
    let listener: () => void = () => undefined;
    let dark = false;
    vi.stubGlobal(
      'matchMedia',
      vi.fn((query: string) => ({
        matches: dark && query.includes('dark'),
        addEventListener: (_type: string, callback: () => void) => (listener = callback),
        removeEventListener: vi.fn(),
      })),
    );
    return (value: boolean) => {
      dark = value;
      listener();
    };
  }

  it('updates the page when the system theme changes and the preference is "system"', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'system');
    const setSystemDark = mockChangingSystem();
    followSystemTheme();

    setSystemDark(true);

    expect(document.documentElement.dataset.theme).toBe('dark');
  });

  it('keeps an explicit choice when the system theme changes', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'light');
    const setSystemDark = mockChangingSystem();
    followSystemTheme();

    setSystemDark(true);

    expect(document.documentElement.dataset.theme).not.toBe('dark');
  });
});

describe('theme-init script', () => {
  function runThemeInit(win: unknown) {
    const run = new Function('window', 'document', 'localStorage', 'matchMedia', themeInit) as (
      ...globals: unknown[]
    ) => void;
    run(win, document, localStorage, (query: string) => window.matchMedia(query));
  }

  it.each([
    ['dark', false],
    ['light', true],
    ['purple', true],
    ['system', true],
    ['system', false],
    [null, true],
    [null, false],
  ])(
    'applies the same theme as the app before it loads (stored %s, system dark %s)',
    (stored, systemDark) => {
      if (stored) localStorage.setItem(THEME_STORAGE_KEY, stored);
      mockSystemDark(systemDark);

      runThemeInit(window);

      expect(document.documentElement.dataset.theme).toBe(resolveTheme(getThemePreference()));
      expect(document.documentElement.style.display).toBe('');
    },
  );

  it('hides the page and leaves the frame when another site embeds it', () => {
    const top = { location: '' };
    runThemeInit({ top, self: {}, location: { href: 'https://plovatto.github.io/SaudeMais/' } });

    expect(document.documentElement.style.display).toBe('none');
    expect(top.location).toBe('https://plovatto.github.io/SaudeMais/');
    document.documentElement.style.display = '';
  });

  it('stays visible when the portfolio embeds it', () => {
    const top = { location: '' };
    runThemeInit({
      top,
      self: {},
      location: {
        href: 'https://saudemais.plovatto.dev/',
        ancestorOrigins: ['https://plovatto.dev'],
      },
    });

    expect(document.documentElement.style.display).toBe('');
    expect(top.location).toBe('');
  });

  it('leaves the frame when the portfolio is itself embedded by another site', () => {
    const top = { location: '' };
    runThemeInit({
      top,
      self: {},
      location: {
        href: 'https://saudemais.plovatto.dev/',
        ancestorOrigins: ['https://plovatto.dev', 'https://evil.example'],
      },
    });

    expect(document.documentElement.style.display).toBe('none');
    expect(top.location).toBe('https://saudemais.plovatto.dev/');
    document.documentElement.style.display = '';
  });
});
