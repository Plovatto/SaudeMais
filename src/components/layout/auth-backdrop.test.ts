import { describe, expect, it } from 'vitest';
import { contrast, cssToken, overlay } from '@/test/css-tokens';
import indexCss from '@/styles/index.css?raw';
import { authBackdrop, heroBackdrop, heroMutedText } from './auth-backdrop';

const WHITE = '#ffffff';

const gradientEnds = (gradient: string | undefined): [string, string] => {
  const stops = gradient?.match(/#[0-9a-f]{6}/gi) ?? [];
  const first = stops[0];
  const last = stops.at(-1);
  if (!first || !last || stops.length < 2) throw new Error(`Expected hex gradient stops in ${gradient}`);
  return [first, last];
};

const classes = heroBackdrop.split(' ');
const lightGradient = classes.find((name) => name.startsWith('bg-[linear-gradient('));
const darkGradient = classes.includes('dark:bg-(image:--brand-backdrop)')
  ? cssToken(indexCss, 'brand-backdrop')
  : undefined;
const mutedAlpha = Number(/^text-white\/(\d+)$/.exec(heroMutedText)?.[1]) / 100;

describe('hero backdrop', () => {
  it('keeps one deep gradient at every width', () => {
    expect(classes.filter((name) => name !== 'dark:bg-(image:--brand-backdrop)')).toEqual([lightGradient]);
  });

  it('keeps the light mobile gradient on the auth screens', () => {
    const mobile = authBackdrop.split(' ').find((name) => name.startsWith('max-lg:bg-[linear-gradient('));
    expect(authBackdrop.startsWith(heroBackdrop)).toBe(true);
    expect(gradientEnds(mobile)[1]).toBe('#25c3c6');
    expect(authBackdrop.split(' ')).toContain('dark:max-lg:bg-(image:--brand-backdrop)');
  });

  it.each([
    ['light', lightGradient],
    ['dark', darkGradient],
  ])('keeps hero text readable at both gradient ends in the %s theme', (_theme, gradient) => {
    expect(mutedAlpha).toBeGreaterThanOrEqual(0.86);
    for (const end of gradientEnds(gradient)) {
      expect(contrast(WHITE, end), `white on ${end}`).toBeGreaterThanOrEqual(4.5);
      expect(contrast(overlay(WHITE, mutedAlpha, end), end), `muted white on ${end}`).toBeGreaterThanOrEqual(
        4.5,
      );
    }
  });
});
