import { describe, expect, it } from 'vitest';
import { contrast, cssToken, overlay } from '@/test/css-tokens';
import indexCss from '@/styles/index.css?raw';
import motionCss from '@/styles/motion.css?raw';
import { heroMutedText } from '@components/layout/auth-backdrop';
import heroCss from './hero-scene.css?raw';
import css from './landing-motion.css?raw';
import { LANDING_MS } from './landing-motion';
import sectionsCss from './landing-sections.css?raw';
import { BAND_MUTED_TEXT } from './landing-sections';

const TOKEN_OF = {
  reveal: 'lp-duration-reveal',
  exit: 'lp-duration-exit',
  stagger: 'lp-stagger',
} satisfies Record<keyof typeof LANDING_MS, string>;

const MOTION_ALLOWED = '@media (prefers-reduced-motion: no-preference)';

const WHITE = '#ffffff';

const reduced = css.slice(css.indexOf('@media (prefers-reduced-motion: reduce)'));

const LARGE_TEXT = 3;

const STYLESHEETS = [
  ['landing-motion.css', css],
  ['hero-scene.css', heroCss],
  ['landing-sections.css', sectionsCss],
] as const;

const keyframesOf = (source: string) =>
  [...source.matchAll(/@keyframes ([\w-]+)/g)].map((match) => match[1]!);

const borrowedKeyframes = (source: string) => {
  const own = new Set(keyframesOf(source));
  const used = [...source.matchAll(/animation:\s*([^;]+);/g)].flatMap((match) =>
    match[1]!.split(',').map((layer) => layer.trim().split(/\s+/)[0]!),
  );
  return [...new Set(used.filter((name) => !own.has(name)))];
};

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

  it('finds the product keyframes the landing borrows', () => {
    expect(STYLESHEETS.flatMap(([, source]) => borrowedKeyframes(source)).length).toBeGreaterThan(0);
  });

  it('names every keyframe once across the landing stylesheets', () => {
    const names = STYLESHEETS.flatMap(([, source]) => keyframesOf(source));
    expect(names.length).toBeGreaterThan(0);
    expect(names.filter((name, index) => names.indexOf(name) !== index)).toEqual([]);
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
    for (const name of borrowedKeyframes(source)) {
      expect(motionCss, name).toMatch(new RegExp(`--animate-[\\w-]+:\\s*${name}\\s`));
    }
  });
});

describe('hero stage', () => {
  it('keeps every hero animation behind the motion query and hides nothing without it', () => {
    const still = withoutMotionBlocks(heroCss).replace(/@supports [^{]*/g, '');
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
      expect(contrast(overlay(WHITE, mutedShare, background), background), background).toBeGreaterThanOrEqual(
        4.5,
      );
    }
  });
});

const sectionsToken = (name: string) => {
  const value = cssToken(sectionsCss, name);
  if (!value) throw new Error(`Missing --${name} in landing-sections.css`);
  return value;
};

const hexesOf = (value: string) => value.match(/#[0-9a-f]{6}/gi) ?? [];

const darkToken = (name: string) => {
  const value = new RegExp(`\\[data-theme='dark'\\] \\{[^}]*--${name}:\\s*(#[0-9a-f]{6})`).exec(
    indexCss,
  )?.[1];
  if (!value) throw new Error(`Missing dark --${name}`);
  return value;
};

const lightToken = (name: string) => {
  const value = cssToken(indexCss, name);
  if (!value) throw new Error(`Missing --${name}`);
  return value;
};

const PALETTE = ['ink', 'abyss', 'deep', 'tide', 'teal', 'mint', 'glow'];

const DARK_STOPS = ['lp-ink', 'lp-abyss', 'lp-deep'].map(sectionsToken);

function bandBackgrounds(): string[] {
  const rules = [...sectionsCss.matchAll(/\[data-lp-(?:band='\w+'|glow)\] \{([^}]*)\}/g)].map(
    (match) => match[1]!,
  );
  const mixes = rules.flatMap((rule) =>
    [...rule.matchAll(/var\(--lp-(\w+)\) (\d+)%/g)].map(
      (match) => [sectionsToken(`lp-${match[1]}`), Number(match[2]) / 100] as const,
    ),
  );
  expect(mixes.length).toBeGreaterThan(0);
  return [
    ...DARK_STOPS,
    ...mixes.flatMap(([color, share]) => DARK_STOPS.map((stop) => overlay(color, share, stop))),
  ];
}

describe('landing sections', () => {
  it('shares the hero palette', () => {
    for (const name of PALETTE) expect(sectionsToken(`lp-${name}`), name).toBe(heroToken(`lp-hero-${name}`));
  });

  it('keeps every section animation behind the motion query and hides nothing without it', () => {
    const still = withoutMotionBlocks(sectionsCss);
    expect(sectionsCss).toContain(MOTION_ALLOWED);
    expect(still).not.toMatch(/(?<![\w-])animation(-[\w-]+)?\s*:/);
    expect(still).not.toMatch(/(?<![\w-])transition(-[\w-]+)?\s*:/);
    expect(still).not.toMatch(/(?<![\w-])opacity:\s*0(?![.\d])/);
    expect(still).not.toMatch(/clip-path:\s*circle\(0%/);
  });

  it('plays the reveals over time instead of tying them to the scroll position', () => {
    for (const source of [css, sectionsCss]) expect(source).not.toMatch(/animation-timeline|view-timeline/);
  });

  it('plays the entrance and the exit of every revealed item with real durations', () => {
    expect(css).toMatch(
      /\[data-reveal\] \{[^}]*transition-property: opacity, transform, clip-path;[^}]*var\(--lp-duration-exit\)/,
    );
    expect(css).toMatch(
      /\[data-reveal='shown'\] \{[^}]*var\(--lp-duration-reveal\);[^}]*calc\(var\(--lp-i, 0\) \* var\(--lp-stagger\)\)/,
    );
  });

  it('lifts an item out through the top and brings it back from there', () => {
    expect(css).toMatch(
      /\[data-reveal='hidden'\]\[data-reveal-from='above'\] \{[^}]*opacity: 0;[^}]*calc\(var\(--lp-shift-reveal\) \* -1\)/,
    );
  });

  it.each(['slide', 'pop', 'draw'])('gives the %s items their own entrance pose', (motion) => {
    expect(css).toContain(`[data-reveal='hidden'][data-motion='${motion}']`);
  });

  it('animates the journey with transform and opacity only', () => {
    const keyframes = sectionsCss.match(/@keyframes lp-journey-[\w-]+ \{[\s\S]*?\n {2}\}\n/g) ?? [];
    expect(keyframes.length).toBeGreaterThan(0);
    for (const block of keyframes) {
      const properties = [...block.matchAll(/^\s+([\w-]+):/gm)].map((match) => match[1]);
      expect(properties.length, block.split('\n')[0]).toBeGreaterThan(0);
      for (const name of properties) expect(['opacity', 'transform'], block.split('\n')[0]).toContain(name);
    }
  });

  it('never follows the pointer, blurs the backdrop or animates filters', () => {
    expect(sectionsCss).not.toMatch(/\(hover: hover\)|pointer: fine|:hover|backdrop-filter/);
    expect(sectionsCss.match(/(?<![\w-])filter:\s*(?!none)[^;]+;/g)).toBeNull();
  });

  it('keeps band text readable on every band background', () => {
    const mutedShare = Number(/^text-white\/(\d+)$/.exec(BAND_MUTED_TEXT)?.[1]) / 100;
    expect(mutedShare).toBeGreaterThan(0);
    for (const background of bandBackgrounds()) {
      expect(contrast(WHITE, background), background).toBeGreaterThanOrEqual(4.5);
      expect(contrast(overlay(WHITE, mutedShare, background), background), background).toBeGreaterThanOrEqual(
        4.5,
      );
    }
  });

  it('keeps the accent words readable on light pages, dark pages and bands', () => {
    const lightPages = [lightToken('surface'), lightToken('canvas')];
    for (const stop of hexesOf(sectionsToken('lp-accent-page'))) {
      for (const page of lightPages)
        expect(contrast(stop, page), `${stop} on ${page}`).toBeGreaterThanOrEqual(4.5);
      expect(contrast(stop, lightToken('role-soft')), stop).toBeGreaterThanOrEqual(LARGE_TEXT);
    }
    const darkPages = [...bandBackgrounds(), darkToken('surface'), darkToken('canvas')];
    for (const stop of hexesOf(sectionsToken('lp-accent-band')))
      for (const page of darkPages)
        expect(contrast(stop, page), `${stop} on ${page}`).toBeGreaterThanOrEqual(4.5);
  });
});
