import { describe, expect, it } from 'vitest';
import { cssToken } from '@/test/css-tokens';
import { MOTION_EASE, MOTION_MS } from '@lib/motion';
import css from './index.css?raw';
import motionCss from './motion.css?raw';

function block(selector: string): Record<string, string> {
  const escaped = selector.replace(/[[\]().*+?^$|\\]/g, '\\$&');
  const match = new RegExp(`^${escaped} \\{([^}]*)\\}`, 'm').exec(css);
  if (!match?.[1]) throw new Error(`Block not found: ${selector}`);
  const entries = [...match[1].matchAll(/--([\w-]+):\s*([^;]+);/g)].map((m): [string, string] => [
    m[1]!,
    m[2]!.trim(),
  ]);
  return Object.fromEntries(entries);
}

function luminance(hex: string): number {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) throw new Error(`Expected a 6-digit hex color, got ${hex}`);
  const channels = (hex.slice(1).match(/../g) ?? [])
    .map((part) => parseInt(part, 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * channels[0]! + 0.7152 * channels[1]! + 0.0722 * channels[2]!;
}

function contrast(a: string | undefined, b: string | undefined): number {
  const [light, dark] = [luminance(a ?? ''), luminance(b ?? '')].sort((x, y) => y - x);
  return (light! + 0.05) / (dark! + 0.05);
}

const LIGHT = ":root,\n[data-theme='light']";
const DARK_ROOT = ":root[data-theme='dark']";
const DARK = `${DARK_ROOT},\n[data-theme='dark']`;
const roleBlock = (theme: string, role: string) =>
  theme === LIGHT ? `[data-role='${role}']` : `${DARK_ROOT} [data-role='${role}']`;
const backgrounds = ['canvas', 'surface', 'surface-muted'];

describe.each([
  ['light', LIGHT],
  ['dark', DARK],
])('%s theme', (_name, theme) => {
  const base = { ...block(LIGHT), ...(theme === DARK ? block(DARK) : {}) };

  it.each(['text', 'text-secondary', 'text-muted', 'success-text', 'danger-text', 'warning-text'])(
    '%s reaches 4.5:1 on every background',
    (token) => {
      for (const background of backgrounds) {
        expect(contrast(base[token], base[background]), `${token} on ${background}`).toBeGreaterThanOrEqual(
          4.5,
        );
      }
    },
  );

  it.each(['success', 'danger', 'warning'])('%s text reaches 4.5:1 on its soft background', (status) => {
    expect(contrast(base[`${status}-text`], base[`${status}-soft`])).toBeGreaterThanOrEqual(4.5);
  });

  it.each(['success', 'danger'])('text on the %s button reaches 4.5:1', (status) => {
    expect(contrast(base[`on-${status}`], base[`${status}-strong`])).toBeGreaterThanOrEqual(4.5);
  });

  it('text on the hovered danger button reaches 4.5:1', () => {
    expect(contrast(base['on-danger'], base['danger-strong-hover'])).toBeGreaterThanOrEqual(4.5);
  });

  it('keeps field borders visible on every background (3:1)', () => {
    for (const background of backgrounds) {
      expect(contrast(base['border-field'], base[background]), background).toBeGreaterThanOrEqual(3);
      expect(contrast(base['danger'], base[background]), `danger on ${background}`).toBeGreaterThanOrEqual(3);
    }
  });

  it('keeps the switch thumb visible on the off track (3:1)', () => {
    expect(contrast(base['surface'], base['border-field'])).toBeGreaterThanOrEqual(3);
  });

  it.each(['chart-1', 'chart-2', 'chart-3', 'chart-4'])(
    'keeps the %s chart mark visible on cards (3:1)',
    (token) => {
      expect(contrast(base[token], base['surface'])).toBeGreaterThanOrEqual(3);
    },
  );

  it('keeps the focus ring visible outside a role (3:1)', () => {
    expect(contrast(base['focus'], base['canvas'])).toBeGreaterThanOrEqual(3);
  });

  describe.each(['patient', 'doctor', 'admin'])('%s role', (role) => {
    const colors = {
      ...base,
      ...block(roleBlock(LIGHT, role)),
      ...(theme === DARK ? block(roleBlock(DARK, role)) : {}),
    };

    it.each(['role-strong', 'role-strong-hover'])('reaches 4.5:1 for text on %s', (token) => {
      expect(contrast(colors['on-role'], colors[token])).toBeGreaterThanOrEqual(4.5);
    });

    it('reaches 4.5:1 for role-colored and main text on surfaces and on the soft role background', () => {
      for (const background of [colors['surface'], colors['canvas'], colors['role-soft']]) {
        expect(contrast(colors['role-text'], background)).toBeGreaterThanOrEqual(4.5);
        expect(contrast(colors['text'], background)).toBeGreaterThanOrEqual(4.5);
      }
    });

    it('keeps the selected border visible on every surface (3:1)', () => {
      for (const background of ['canvas', 'surface', 'surface-muted']) {
        expect(contrast(colors['role-strong'], colors[background]), background).toBeGreaterThanOrEqual(3);
      }
    });

    it('keeps the focus ring visible on the page and on every surface (3:1)', () => {
      for (const background of ['canvas', 'surface', 'surface-muted', 'role-soft']) {
        expect(contrast(colors['focus'], colors[background]), background).toBeGreaterThanOrEqual(3);
      }
    });
  });
});

describe('Figma colors', () => {
  it('keeps the original role colors for decorative surfaces', () => {
    expect(block("[data-role='patient']")['role']).toBe('#21bfc2');
    expect(block("[data-role='doctor']")['role']).toBe('#65a8f5');
    expect(block("[data-role='admin']")['role']).toBe('#909090');
  });

  it('replaces the default Tailwind palette and scales, so only tokens can be used', () => {
    for (const reset of ['--color-*: initial;', '--radius-*: initial;', '--shadow-*: initial;']) {
      expect(css).toContain(reset);
    }
  });
});

describe('interaction variants', () => {
  const unavailable = /@custom-variant unavailable \((.+)\);/.exec(css)?.[1]?.replaceAll('&', 'button') ?? '';

  function button(attributes: Record<string, string>): HTMLButtonElement {
    const element = document.createElement('button');
    for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
    return element;
  }

  it('dims disabled controls but not ones that are only busy', () => {
    expect(button({ disabled: '' }).matches(unavailable)).toBe(true);
    expect(button({ 'aria-disabled': 'true' }).matches(unavailable)).toBe(true);
    expect(button({ disabled: '', 'aria-busy': 'true' }).matches(unavailable)).toBe(true);
    expect(button({ 'aria-disabled': 'true', 'aria-busy': 'true' }).matches(unavailable)).toBe(false);
    expect(button({}).matches(unavailable)).toBe(false);
  });
});

describe('motion tokens', () => {
  const token = (name: string) => cssToken(motionCss, name);
  const ms = (name: string) => Number.parseFloat(token(name) ?? '');

  it('keeps the motion tokens out of the base stylesheet', () => {
    expect(css).toContain("@import './motion.css';");
    expect(css).not.toMatch(/--(ease|duration|animate)-[\w-]+:/);
    expect(css).not.toMatch(/@keyframes|view-transition/);
  });

  it.each([
    ['duration-instant', MOTION_MS.instant],
    ['duration-fast', MOTION_MS.fast],
    ['duration-base', MOTION_MS.base],
    ['duration-slow', MOTION_MS.slow],
    ['duration-fast-exit', MOTION_MS.fastExit],
    ['duration-base-exit', MOTION_MS.baseExit],
    ['duration-slow-exit', MOTION_MS.slowExit],
    ['duration-spring', MOTION_MS.spring],
    ['duration-intro', MOTION_MS.intro],
  ])('keeps --%s in sync with the timers that wait for it', (name, value) => {
    expect(token(name)).toBe(`${value}ms`);
  });

  it.each(['fast', 'base', 'slow'])('exits about 20%% faster than the %s entrance', (step) => {
    expect(ms(`duration-${step}-exit`) / ms(`duration-${step}`)).toBeCloseTo(0.8, 1);
  });

  it('keeps product interactions at 300ms or less', () => {
    for (const step of ['instant', 'fast', 'base', 'slow']) {
      expect(ms(`duration-${step}`)).toBeLessThanOrEqual(300);
    }
  });

  it.each([
    ['ease-out', MOTION_EASE.out],
    ['ease-in-out', MOTION_EASE.inOut],
  ])('keeps the scripted --%s in sync with its token', (name, value) => {
    expect(token(name)).toBe(value);
  });

  it('keeps the scripted spring in sync with its token', () => {
    const normalize = (value: string) => value.replace(/\s+/g, '');
    expect(normalize(token('ease-spring') ?? '')).toBe(normalize(MOTION_EASE.spring));
  });

  it('never uses ease-in or a loose cubic-bezier in an animation', () => {
    const animations = [...motionCss.matchAll(/--animate-[\w-]+:([^;]+);/g)].map((m) => m[1]!);
    for (const value of animations) {
      expect(value).not.toMatch(/\bease-in\b(?!-)|cubic-bezier/);
    }
  });

  it('drives the fade animation from its duration token', () => {
    expect(token('animate-fade')).toBe('fade var(--duration-base) var(--ease-out) both');
  });

  it('shakes an error only after it has revealed, without holding the shake start during the reveal', () => {
    const [reveal, shake] = (token('animate-reveal-shake') ?? '')
      .split(',')
      .map((part) => part.trim().replace(/\s+/g, ' '));
    expect(reveal).toBe(token('animate-reveal-down'));
    expect(shake).toBe('shake var(--duration-shake) var(--ease-in-out) var(--duration-base)');
  });

  it('turns movement and view transitions off when motion is reduced', () => {
    const reduced = motionCss.slice(motionCss.indexOf('@media (prefers-reduced-motion: reduce)'));
    expect(reduced).toMatch(/--shift-md: 0px;/);
    expect(reduced).toMatch(/::view-transition-new\(\*\)\s*\{\s*animation: none !important;/);
  });

  it('never transitions the sheet height when motion is reduced, so it can be measured', () => {
    const reduced = motionCss.slice(motionCss.indexOf('@media (prefers-reduced-motion: reduce)'));
    const properties = /dialog\[data-sheet\] \{\s*transition-property: ([^;]+) !important;/.exec(
      reduced,
    )?.[1];
    expect(properties).toContain('opacity');
    expect(properties).not.toMatch(/height|all/);
  });
});
