import { act, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { reportIntersection, stubIntersectionObserver } from '@/test/intersection-observer';
import { stubMatchMedia } from '@/test/match-media';
import { i18n } from '@lib/i18n';
import { MOTION_QUERY } from '@lib/motion';
import { FinalCta } from './FinalCta';

const TITLE = 'Comece a cuidar da sua saúde em um só lugar.';

const band = () => screen.getByRole('region', { name: TITLE });

function setVisibility(state: DocumentVisibilityState) {
  Object.defineProperty(document, 'visibilityState', { value: state, configurable: true });
  act(() => {
    document.dispatchEvent(new Event('visibilitychange'));
  });
}

function renderBand() {
  stubMatchMedia((query) => query === MOTION_QUERY);
  const observers = stubIntersectionObserver();
  render(
    <MemoryRouter>
      <FinalCta />
    </MemoryRouter>,
  );
  const connected = () => observers.filter((observer) => observer.disconnect.mock.calls.length === 0);
  return (isIntersecting: boolean) => act(() => reportIntersection(connected(), isIntersecting));
}

beforeEach(async () => {
  await i18n.loadNamespaces('landing');
});

afterEach(() => {
  setVisibility('visible');
});

describe('final call to action', () => {
  it('keeps the plain sentence as the heading name around the accent words', () => {
    renderBand();

    const heading = screen.getByRole('heading', { level: 2, name: TITLE });
    expect(heading.querySelector('[data-lp-accent]')).toHaveTextContent('em um só lugar.');
    expect(screen.getByRole('link', { name: 'Criar conta' })).toHaveAttribute('href', '/cadastro');
    expect(screen.getByRole('link', { name: 'Entrar' })).toHaveAttribute('href', '/login');
  });

  it('runs the aurora and the pulse only while the band is on screen and the tab is visible', () => {
    const report = renderBand();
    expect(band()).toHaveAttribute('data-paused');

    report(true);
    expect(band()).not.toHaveAttribute('data-paused');

    setVisibility('hidden');
    expect(band()).toHaveAttribute('data-paused');
    setVisibility('visible');

    report(false);
    expect(band()).toHaveAttribute('data-paused');
  });

  it('beats the logo once, the first time the band shows up', () => {
    const report = renderBand();
    expect(band()).not.toHaveAttribute('data-lp-shown');

    report(true);
    expect(band()).toHaveAttribute('data-lp-shown');

    report(false);
    expect(band()).toHaveAttribute('data-lp-shown');
  });
});
