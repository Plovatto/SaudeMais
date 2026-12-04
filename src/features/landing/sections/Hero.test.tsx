import { act, fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { stubIntersectionObserver } from '@/test/intersection-observer';
import { stubMatchMedia } from '@/test/match-media';
import { i18n } from '@lib/i18n';
import { Hero } from './Hero';

const TITLE = 'Toda a sua saúde em um só lugar.';
const KEYWORDS = ['Consultas.', 'Exames.', 'Receitas.', 'Lembretes.'];

function renderHero({ offscreen = false } = {}) {
  const view = render(
    <MemoryRouter>
      <Hero endRef={createRef()} offscreen={offscreen} />
    </MemoryRouter>,
  );
  const hero = () => {
    const section = view.container.querySelector<HTMLElement>('[data-lp-hero]');
    if (!section) throw new Error('Hero section not found');
    return section;
  };
  const keyword = () => {
    const word = view.container.querySelector<HTMLElement>('[data-lp-keyword]');
    if (!word) throw new Error('Rotating keyword not found');
    return word;
  };
  const rerender = (props: { offscreen?: boolean }) =>
    view.rerender(
      <MemoryRouter>
        <Hero endRef={createRef()} offscreen={props.offscreen ?? offscreen} />
      </MemoryRouter>,
    );
  return { hero, keyword, rerender };
}

function setVisibility(state: DocumentVisibilityState) {
  Object.defineProperty(document, 'visibilityState', { value: state, configurable: true });
  act(() => {
    document.dispatchEvent(new Event('visibilitychange'));
  });
}

beforeEach(async () => {
  await i18n.loadNamespaces('landing');
});

afterEach(() => {
  setVisibility('visible');
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('hero', () => {
  it('keeps the static sentence as the heading name while the keyword rotates', () => {
    const { keyword } = renderHero();
    const heading = screen.getByRole('heading', { level: 1, name: TITLE });

    expect(keyword().closest('[aria-hidden="true"]')).not.toBeNull();
    for (const word of [...KEYWORDS, KEYWORDS[0]!]) {
      expect(keyword()).toHaveTextContent(word);
      expect(heading).toHaveAccessibleName(TITLE);
      fireEvent.animationIteration(keyword());
    }
  });

  it('ignores animation cycles that bubble up from inside the keyword', () => {
    const { keyword } = renderHero();
    const inner = document.createElement('span');
    keyword().append(inner);

    fireEvent.animationIteration(inner);

    expect(keyword()).toHaveTextContent(KEYWORDS[0]!);
  });

  it('pauses while the hero is off screen or the tab is hidden', () => {
    const { hero, rerender } = renderHero();

    rerender({ offscreen: true });
    expect(hero()).toHaveAttribute('data-paused');

    rerender({ offscreen: false });
    setVisibility('hidden');
    expect(hero()).toHaveAttribute('data-paused');

    setVisibility('visible');
    expect(hero()).not.toHaveAttribute('data-paused');
  });

  it('plays the entrance again each time the copy comes back on screen', () => {
    const instances = stubIntersectionObserver();
    const { hero } = renderHero();
    const observer = instances.find(({ observed }) =>
      observed.some((node) => node.hasAttribute('data-lp-copy')),
    );
    expect(hero()).toHaveAttribute('data-lp-hero', 'entrance');

    act(() =>
      observer?.callback([{ isIntersecting: false, boundingClientRect: { bottom: -10 } as DOMRectReadOnly }]),
    );
    expect(hero()).toHaveAttribute('data-lp-hero', 'still');

    act(() =>
      observer?.callback([{ isIntersecting: true, boundingClientRect: { bottom: 300 } as DOMRectReadOnly }]),
    );
    expect(hero()).toHaveAttribute('data-lp-hero', 'entrance');
  });

  it('settles in its final state with no timers or frame loops when motion is reduced', () => {
    stubMatchMedia(() => false);
    vi.useFakeTimers();
    const frame = vi.spyOn(window, 'requestAnimationFrame');
    const { hero, keyword } = renderHero();

    fireEvent.pointerMove(hero(), { clientX: 200, clientY: 120 });
    act(() => {
      vi.advanceTimersByTime(30_000);
    });

    expect(vi.getTimerCount()).toBe(0);
    expect(frame).not.toHaveBeenCalled();
    expect(hero().getAttribute('style')).toBeNull();
    expect(keyword()).toHaveTextContent(KEYWORDS[0]!);
    expect(screen.getByRole('heading', { level: 1, name: TITLE })).toBeVisible();
  });
});
