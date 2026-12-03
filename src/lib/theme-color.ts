import { PWA_BRAND_COLOR } from '@config/pwa-brand';

export interface ThemeColorInput {
  splashing: boolean;
  brand: boolean;
  surface: string;
}

const META_SELECTOR = 'meta[name="theme-color"]';

export const themeColorFor = ({ splashing, brand, surface }: ThemeColorInput): string =>
  splashing || brand || surface === '' ? PWA_BRAND_COLOR : surface;

export function applyThemeColor(color: string, root: ParentNode = document): void {
  for (const meta of root.querySelectorAll<HTMLMetaElement>(META_SELECTOR)) meta.content = color;
}

function readSurface(desktop: boolean): string {
  const holder = document.querySelector('[data-role]') ?? document.documentElement;
  return getComputedStyle(holder)
    .getPropertyValue(desktop ? '--canvas' : '--surface')
    .trim();
}

export function syncThemeColor({ brand, desktop }: { brand: boolean; desktop: boolean }): void {
  const splashing = document.documentElement.dataset['splashing'] !== undefined;
  applyThemeColor(themeColorFor({ splashing, brand, surface: readSurface(desktop) }));
}

export function watchThemeColorInputs(onChange: () => void): () => void {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme', 'data-splashing'],
  });
  return () => observer.disconnect();
}
