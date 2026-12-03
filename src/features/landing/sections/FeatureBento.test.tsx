import { act, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { stubIntersectionObserver } from '@/test/intersection-observer';
import { stubMatchMedia } from '@/test/match-media';
import { i18n } from '@lib/i18n';
import { MOTION_QUERY } from '@lib/motion';
import { LANDING_MS } from '../landing-motion';
import { FeatureBento } from './FeatureBento';

const BOOKED = 'Consulta marcada';
const ANSWER =
  'É um exame de sangue que avalia glóbulos vermelhos, brancos e plaquetas. Seu médico interpreta o resultado.';
const NOTICES = ['Consulta amanhã às 09:30', 'Hora do remédio: Losartana 50 mg'];

const mockOf = (title: string) => {
  const mock = screen.getByRole('heading', { level: 3, name: title }).closest('li')?.querySelector('[inert]');
  if (!(mock instanceof HTMLElement)) throw new Error(`Mock for ${title} not found`);
  return mock;
};

function expectFinalFrames() {
  expect(within(mockOf('Agende em poucos toques')).getByText(BOOKED)).toBeVisible();
  expect(mockOf('Assistente para tirar dúvidas')).toHaveTextContent(ANSWER);
  const notices = within(mockOf('Avisos no celular'));
  for (const notice of NOTICES) expect(notices.getByText(notice)).toBeVisible();
}

beforeEach(async () => {
  await i18n.loadNamespaces('landing');
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('feature bento', () => {
  it('shows each demo at its final frame when motion is reduced', () => {
    stubMatchMedia(() => false);
    render(<FeatureBento />);

    expectFinalFrames();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('stops each demo on its final frame after two rounds', () => {
    stubMatchMedia((query) => query === MOTION_QUERY);
    const observers = stubIntersectionObserver();
    render(<FeatureBento />);

    act(() => {
      for (const observer of observers)
        observer.callback(observer.observed.map((target) => ({ isIntersecting: true, target })));
    });
    expect(within(mockOf('Agende em poucos toques')).queryByText(BOOKED)).not.toBeInTheDocument();
    expect(within(mockOf('Avisos no celular')).queryByText(NOTICES[0]!)).not.toBeInTheDocument();

    let rounds = 0;
    while (vi.getTimerCount() > 0 && rounds < 100) {
      act(() => {
        vi.runOnlyPendingTimers();
      });
      rounds += 1;
    }

    expect(vi.getTimerCount()).toBe(0);
    expectFinalFrames();
    act(() => {
      vi.advanceTimersByTime(LANDING_MS.cycleDemo * 4);
    });
    expectFinalFrames();
  });
});
