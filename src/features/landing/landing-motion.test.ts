import { describe, expect, it } from 'vitest';
import { cssToken } from '@/test/css-tokens';
import indexCss from '@/styles/index.css?raw';
import motionCss from '@/styles/motion.css?raw';
import css from './landing-motion.css?raw';
import { LANDING_MS } from './landing-motion';

const TOKEN_OF = {
  reveal: 'lp-duration-reveal',
  revealMove: 'lp-duration-reveal-move',
  device: 'lp-duration-device',
  draw: 'lp-duration-draw',
  stagger: 'lp-stagger',
  staggerItem: 'lp-stagger-item',
  cycleTabs: 'lp-cycle-tabs',
  cycleDemo: 'lp-cycle-demo',
} satisfies Record<keyof typeof LANDING_MS, string>;

const reduced = css.slice(css.indexOf('@media (prefers-reduced-motion: reduce)'));

describe('landing motion tokens', () => {
  it('mirrors every scripted duration in the stylesheet', () => {
    expect(Object.keys(TOKEN_OF).sort()).toEqual(Object.keys(LANDING_MS).sort());
    for (const [key, name] of Object.entries(TOKEN_OF)) {
      expect(cssToken(css, name), name).toBe(`${LANDING_MS[key as keyof typeof LANDING_MS]}ms`);
    }
  });

  it('prefixes every custom property with --lp-', () => {
    const names = [...css.matchAll(/(?<![\w-])--([\w-]+):/g)].map((match) => match[1]!);
    expect(names.length).toBeGreaterThan(0);
    for (const name of names) expect(name.startsWith('lp-'), name).toBe(true);
  });

  it('keeps the landing tokens out of the product stylesheets', () => {
    expect(indexCss).not.toContain('--lp-');
    expect(motionCss).not.toContain('--lp-');
  });

  it('allows a loose curve only in the reveal ease', () => {
    const rest = css.replace(/--lp-ease-reveal:[^;]+;/, '');
    expect(rest).not.toMatch(/\bease-in\b(?!-)|cubic-bezier/);
    expect(cssToken(css, 'lp-ease-reveal')).toMatch(/^cubic-bezier\(/);
  });

  it('shows everything in its final state when motion is reduced', () => {
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    expect(reduced).toMatch(
      /\[data-reveal='hidden'\][^{]*\{[^}]*opacity: 1;[^}]*filter: none;[^}]*transform: none;[^}]*clip-path: none;/,
    );
  });

  it('only hides content when motion is allowed', () => {
    const allowedAt = css.indexOf('@media (prefers-reduced-motion: no-preference)');
    expect(allowedAt).toBeGreaterThanOrEqual(0);
    expect(css.indexOf("[data-reveal='hidden']")).toBeGreaterThan(allowedAt);
  });

  it('borrows only product keyframes that Tailwind keeps', () => {
    const own = new Set([...css.matchAll(/@keyframes ([\w-]+)/g)].map((match) => match[1]));
    const used = [...css.matchAll(/animation:\s*([^;]+);/g)].flatMap((match) =>
      match[1]!.split(',').map((layer) => layer.trim().split(/\s+/)[0]!),
    );
    const borrowed = [...new Set(used.filter((name) => !own.has(name)))];
    expect(borrowed.length).toBeGreaterThan(0);
    for (const name of borrowed) {
      expect(motionCss, name).toMatch(new RegExp(`--animate-[\\w-]+:\\s*${name}\\s`));
    }
  });
});
