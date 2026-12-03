import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { applyThemeColor, syncThemeColor, themeColorFor } from './theme-color';

describe('themeColorFor', () => {
  it('follows the page surface once the app is showing', () => {
    expect(themeColorFor({ splashing: false, brand: false, surface: '#111a1b' })).toBe('#111a1b');
    expect(themeColorFor({ splashing: false, brand: false, surface: '#ffffff' })).toBe('#ffffff');
  });

  it('keeps the brand color during the splash and on brand pages', () => {
    expect(themeColorFor({ splashing: true, brand: false, surface: '#ffffff' })).toBe('#0a6668');
    expect(themeColorFor({ splashing: false, brand: true, surface: '#ffffff' })).toBe('#0a6668');
  });

  it('keeps the brand color when the surface is unknown', () => {
    expect(themeColorFor({ splashing: false, brand: false, surface: '' })).toBe('#0a6668');
  });
});

describe('applyThemeColor', () => {
  beforeEach(() => {
    document.head.innerHTML =
      '<meta name="theme-color" content="#0a6668" media="(prefers-color-scheme: light)" />' +
      '<meta name="theme-color" content="#031516" media="(prefers-color-scheme: dark)" />';
  });

  afterEach(() => {
    document.head.innerHTML = '';
    delete document.documentElement.dataset.splashing;
  });

  it('sets every theme-color meta so the forced theme wins over the system one', () => {
    applyThemeColor('#ffffff');
    const colors = [...document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')].map(
      (meta) => meta.content,
    );
    expect(colors).toEqual(['#ffffff', '#ffffff']);
  });

  it('uses the brand color while the splash is showing', () => {
    document.documentElement.dataset.splashing = '';
    syncThemeColor({ brand: false, desktop: false });
    expect(document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')?.content).toBe('#0a6668');
  });

  it('follows the canvas on desktop and the surface on small screens', () => {
    document.documentElement.style.setProperty('--canvas', '#eeeeee');
    document.documentElement.style.setProperty('--surface', '#ffffff');
    const color = () => document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')?.content;

    syncThemeColor({ brand: false, desktop: true });
    expect(color()).toBe('#eeeeee');
    syncThemeColor({ brand: false, desktop: false });
    expect(color()).toBe('#ffffff');

    document.documentElement.removeAttribute('style');
  });
});
