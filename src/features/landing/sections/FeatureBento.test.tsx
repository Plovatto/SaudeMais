import { act, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { reportIntersection, stubIntersectionObserver } from '@/test/intersection-observer';
import { stubMatchMedia } from '@/test/match-media';
import { i18n } from '@lib/i18n';
import { MOTION_QUERY } from '@lib/motion';
import { LANDING_MS } from '../landing-motion';
import { FeatureBento } from './FeatureBento';

const BOOKED = 'Consulta marcada';
const ANSWER =
  'É um exame de sangue que avalia glóbulos vermelhos, brancos e plaquetas. Seu médico interpreta o resultado.';
const NOTICES = ['Consulta amanhã às 09:30', 'Hora do remédio: Losartana 50 mg'];

const TICK = 100;
const BOOKED_AT = 4300;
const ALL_ROUNDS_MS = 16000;

const mockOf = (title: string) => {
  const mock = screen.getByRole('heading', { level: 3, name: title }).closest('li')?.querySelector('[inert]');
  if (!(mock instanceof HTMLElement)) throw new Error(`Mock for ${title} not found`);
  return mock;
};

const booked = () => within(mockOf('Agende em poucos toques')).queryByText(BOOKED);

function expectFinalFrames() {
  expect(booked()).toBeVisible();
  expect(mockOf('Assistente para tirar dúvidas')).toHaveTextContent(ANSWER);
  const notices = within(mockOf('Avisos no celular'));
  for (const notice of NOTICES) expect(notices.getByText(notice)).toBeVisible();
}

function advance(ms: number) {
  for (let elapsed = 0; elapsed < ms; elapsed += TICK)
    act(() => {
      vi.advanceTimersByTime(TICK);
    });
}

function setVisibility(state: DocumentVisibilityState) {
  Object.defineProperty(document, 'visibilityState', { value: state, configurable: true });
  act(() => {
    document.dispatchEvent(new Event('visibilitychange'));
  });
}

function renderPlaying() {
  stubMatchMedia((query) => query === MOTION_QUERY);
  const observers = stubIntersectionObserver();
  render(<FeatureBento />);
  const report = (isIntersecting: boolean) => act(() => reportIntersection(observers, isIntersecting));
  return { report };
}

beforeEach(async () => {
  await i18n.loadNamespaces('landing');
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  setVisibility('visible');
});

describe('feature bento', () => {
  it('shows each demo at its final frame when motion is reduced', () => {
    stubMatchMedia(() => false);
    render(<FeatureBento />);

    expectFinalFrames();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('waits at the first frame until the card is in view', () => {
    renderPlaying();

    expect(booked()).not.toBeInTheDocument();
    expect(within(mockOf('Avisos no celular')).queryByText(NOTICES[0]!)).not.toBeInTheDocument();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('stops each demo on its final frame after two rounds', () => {
    const { report } = renderPlaying();
    report(true);

    advance(BOOKED_AT);
    expect(booked()).toBeVisible();
    advance(LANDING_MS.cycleDemo - BOOKED_AT);
    expect(booked()).not.toBeInTheDocument();

    advance(BOOKED_AT);
    expect(booked()).toBeVisible();
    advance(LANDING_MS.cycleDemo - BOOKED_AT);
    expect(booked()).toBeVisible();

    advance(ALL_ROUNDS_MS - 2 * LANDING_MS.cycleDemo);
    expect(vi.getTimerCount()).toBe(0);
    expectFinalFrames();
    advance(LANDING_MS.cycleDemo);
    expectFinalFrames();
  });

  it('starts over from the first frame when the card comes back into view', () => {
    const { report } = renderPlaying();
    report(true);
    advance(ALL_ROUNDS_MS);
    expectFinalFrames();

    report(false);
    expect(booked()).toBeVisible();
    report(true);
    expect(booked()).not.toBeInTheDocument();
    advance(BOOKED_AT);
    expect(booked()).toBeVisible();
  });

  it('freezes the demos while the tab is hidden', () => {
    const { report } = renderPlaying();
    report(true);
    advance(1000);

    setVisibility('hidden');
    expect(vi.getTimerCount()).toBe(0);
    advance(2 * LANDING_MS.cycleDemo);
    expect(booked()).not.toBeInTheDocument();

    setVisibility('visible');
    advance(BOOKED_AT - 900);
    expect(booked()).toBeVisible();
  });
});
