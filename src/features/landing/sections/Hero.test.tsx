import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { stubMatchMedia } from '@/test/match-media';
import { i18n } from '@lib/i18n';
import { Hero } from './Hero';

const TITLE = 'Toda a sua saúde em um só lugar.';
const KEYWORDS = ['Consultas.', 'Exames.', 'Receitas.', 'Lembretes.'];

function renderHero({ entrance = true, offscreen = false } = {}) {
  const view = render(
    <MemoryRouter>
      <Hero endRef={createRef()} entrance={entrance} offscreen={offscreen} />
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
  const rerender = (props: { entrance?: boolean; offscreen?: boolean }) =>
    view.rerender(
      <MemoryRouter>
        <Hero endRef={createRef()} entrance={props.entrance ?? entrance} offscreen={props.offscreen ?? offscreen} />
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

  it('pauses and resumes the ambient motion from a labelled control', async () => {
    const user = userEvent.setup();
    const { hero } = renderHero();
    expect(hero()).not.toHaveAttribute('data-paused');

    await user.click(screen.getByRole('button', { name: 'Pausar animações' }));
    expect(hero()).toHaveAttribute('data-paused');

    await user.click(screen.getByRole('button', { name: 'Retomar animações' }));
    expect(hero()).not.toHaveAttribute('data-paused');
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

  it('marks the entrance only when asked to play it', () => {
    expect(renderHero({ entrance: true }).hero()).toHaveAttribute('data-lp-hero', 'entrance');
    expect(renderHero({ entrance: false }).hero()).toHaveAttribute('data-lp-hero', 'still');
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
