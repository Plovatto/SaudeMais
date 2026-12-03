import { describe, expect, it } from 'vitest';
import { contrast, cssToken, overlay } from '@/test/css-tokens';
import indexCss from '@/styles/index.css?raw';
import motionCss from '@/styles/motion.css?raw';
import { heroMutedText } from '@components/layout/auth-backdrop';
import heroCss from './hero-scene.css?raw';
import css from './landing-motion.css?raw';
import { LANDING_MS } from './landing-motion';

const TOKEN_OF = {
  reveal: 'lp-duration-reveal',
  revealMove: 'lp-duration-reveal-move',
  draw: 'lp-duration-draw',
  stagger: 'lp-stagger',
  staggerItem: 'lp-stagger-item',
  cycleTabs: 'lp-cycle-tabs',
  cycleDemo: 'lp-cycle-demo',
} satisfies Record<keyof typeof LANDING_MS, string>;

const MOTION_ALLOWED = '@media (prefers-reduced-motion: no-preference)';

const WHITE = '#ffffff';

const reduced = css.slice(css.indexOf('@media (prefers-reduced-motion: reduce)'));

const STYLESHEETS = [
  ['landing-motion.css', css],
  ['hero-scene.css', heroCss],
] as const;

const keyframesOf = (source: string) => [...source.matchAll(/@keyframes ([\w-]+)/g)].map((match) => match[1]!);

function withoutMotionBlocks(source: string): string {
  let rest = source;
  for (let at = rest.indexOf(MOTION_ALLOWED); at >= 0; at = rest.indexOf(MOTION_ALLOWED)) {
    let end = rest.indexOf('{', at);
    let depth = 0;
    do {
      if (rest[end] === '{') depth += 1;
      else if (rest[end] === '}') depth -= 1;
      end += 1;
    } while (depth > 0);
    rest = rest.slice(0, at) + rest.slice(end);
  }
  return rest;
}

const heroToken = (name: string) => {
  const value = cssToken(heroCss, name);
  if (!value) throw new Error(`Missing --${name} in hero-scene.css`);
  return value;
};

describe('landing motion tokens', () => {
  it('mirrors every scripted duration in the stylesheet', () => {
    expect(Object.keys(TOKEN_OF).sort()).toEqual(Object.keys(LANDING_MS).sort());
    for (const [key, name] of Object.entries(TOKEN_OF)) {
      expect(cssToken(css, name), name).toBe(`${LANDING_MS[key as keyof typeof LANDING_MS]}ms`);
    }
  });

  it('keeps the landing tokens out of the product stylesheets', () => {
    expect(indexCss).not.toContain('--lp-');
    expect(motionCss).not.toContain('--lp-');
  });

  it('defines the loose curve only in the reveal ease', () => {
    expect(cssToken(css, 'lp-ease-reveal')).toMatch(/^cubic-bezier\(/);
  });

  it('shows everything in its final state when motion is reduced', () => {
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    expect(reduced).toMatch(
      /\[data-reveal='hidden'\][^{]*\{[^}]*opacity: 1;[^}]*filter: none;[^}]*transform: none;[^}]*clip-path: none;/,
    );
  });

  it('only hides content when motion is allowed', () => {
    const allowedAt = css.indexOf(MOTION_ALLOWED);
    expect(allowedAt).toBeGreaterThanOrEqual(0);
    expect(css.indexOf("[data-reveal='hidden']")).toBeGreaterThan(allowedAt);
  });

  it('names the hero keyframes apart from the shared landing ones', () => {
    const shared = new Set(keyframesOf(css));
    expect(keyframesOf(heroCss).filter((name) => shared.has(name))).toEqual([]);
  });
});

describe.each(STYLESHEETS)('%s', (_name, source) => {
  it('prefixes every custom property with --lp-', () => {
    const names = [...source.matchAll(/(?<![\w-])--([\w-]+):/g)].map((match) => match[1]!);
    expect(names.length).toBeGreaterThan(0);
    for (const name of names) expect(name.startsWith('lp-'), name).toBe(true);
  });

  it('allows a loose curve only in the reveal ease', () => {
    const rest = source.replace(/--lp-ease-reveal:[^;]+;/, '');
    expect(rest).not.toMatch(/\bease-in\b(?!-)|cubic-bezier/);
  });

  it('borrows only product keyframes that Tailwind keeps', () => {
    const own = new Set(keyframesOf(source));
    const used = [...source.matchAll(/animation:\s*([^;]+);/g)].flatMap((match) =>
      match[1]!.split(',').map((layer) => layer.trim().split(/\s+/)[0]!),
    );
    const borrowed = [...new Set(used.filter((name) => !own.has(name)))];
    expect(borrowed.length).toBeGreaterThan(0);
    for (const name of borrowed) {
      expect(motionCss, name).toMatch(new RegExp(`--animate-[\\w-]+:\\s*${name}\\s`));
    }
  });
});

describe('hero stage', () => {
  it('keeps every hero animation behind the motion query and hides nothing without it', () => {
    const still = withoutMotionBlocks(heroCss);
    expect(heroCss).toContain(MOTION_ALLOWED);
    expect(still).not.toMatch(/(?<![\w-])animation(-[\w-]+)?\s*:/);
    expect(still).not.toMatch(/(?<![\w-])transition\s*:/);
    expect(still).not.toMatch(/(?<![\w-])opacity:\s*0(?![.\d])/);
  });

  it('never follows the pointer', () => {
    expect(heroCss).not.toMatch(/\(hover: hover\)|pointer: fine|--lp-r[xy]/);
    expect(css).not.toMatch(/\(hover: hover\)|pointer: fine|--lp-r[xy]/);
  });

  it('keeps filters and shadows out of everything but the one-time word reveal', () => {
    expect(heroCss).not.toMatch(/backdrop-filter/);
    const keyframes = heroCss.match(/@keyframes [\w-]+ \{[\s\S]*?\n {2}\}\n/g) ?? [];
    expect(keyframes.length).toBeGreaterThan(0);
    const rest = keyframes.filter((block) => !block.startsWith('@keyframes lp-hero-word '));
    for (const block of rest) expect(block, block.split('\n')[0]).not.toMatch(/filter|box-shadow/);
  });

  it('keeps the hero copy readable on the stage and on the aurora behind it', () => {
    const deep = heroToken('lp-hero-deep');
    const mintShare = Number(/var\(--lp-hero-mint\) (\d+)%/.exec(heroCss)?.[1]) / 100;
    const mutedShare = Number(/^text-white\/(\d+)$/.exec(heroMutedText)?.[1]) / 100;
    const behindCopy = [
      ...['lp-hero-ink', 'lp-hero-abyss', 'lp-hero-deep', 'lp-hero-tide'].map(heroToken),
      overlay(heroToken('lp-hero-mint'), mintShare, deep),
    ];
    for (const background of behindCopy) {
      expect(contrast(WHITE, background), background).toBeGreaterThanOrEqual(4.5);
      expect(contrast(overlay(WHITE, mutedShare, background), background), background).toBeGreaterThanOrEqual(4.5);
    }
  });
});
