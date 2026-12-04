import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { reportIntersection, stubIntersectionObserver } from '@/test/intersection-observer';
import { stubMatchMedia } from '@/test/match-media';
import { i18n } from '@lib/i18n';
import { MOTION_QUERY } from '@lib/motion';
import { ProductFacts } from './ProductFacts';

const FACTS = [
  'Paciente, médico e clínica',
  'Português e inglês',
  'Tema claro e escuro',
  'Instala como app no celular',
  'Relatórios em Excel e PDF',
];

const strip = () => screen.getByRole('region', { name: 'O Saúde+ em resumo' });

function setVisibility(state: DocumentVisibilityState) {
  Object.defineProperty(document, 'visibilityState', { value: state, configurable: true });
  act(() => {
    document.dispatchEvent(new Event('visibilitychange'));
  });
}

function renderMoving() {
  stubMatchMedia((query) => query === MOTION_QUERY);
  const observers = stubIntersectionObserver();
  render(<ProductFacts />);
  return (isIntersecting: boolean) => act(() => reportIntersection(observers, isIntersecting));
}

beforeEach(async () => {
  await i18n.loadNamespaces('landing');
});

afterEach(() => {
  setVisibility('visible');
});

describe('product facts marquee', () => {
  it('reads each fact once while the strip repeats them for the loop', () => {
    const report = renderMoving();
    report(true);

    const lists = strip().querySelectorAll('ul');
    expect(lists).toHaveLength(2);
    expect(lists[1]).toHaveAttribute('aria-hidden', 'true');
    const list = within(strip()).getByRole('list');
    expect(
      within(list)
        .getAllByRole('listitem')
        .map((item) => item.textContent),
    ).toEqual(FACTS);
  });

  it('moves only while it is on screen', () => {
    const report = renderMoving();
    expect(strip()).toHaveAttribute('data-paused');

    report(true);
    expect(strip()).not.toHaveAttribute('data-paused');

    report(false);
    expect(strip()).toHaveAttribute('data-paused');
  });

  it('stops with the pause button and starts again with resume', async () => {
    const user = userEvent.setup();
    const report = renderMoving();
    report(true);

    await user.click(screen.getByRole('button', { name: 'Pausar faixa' }));
    expect(strip()).toHaveAttribute('data-paused');

    await user.click(screen.getByRole('button', { name: 'Retomar faixa' }));
    expect(strip()).not.toHaveAttribute('data-paused');
    expect(screen.getByRole('button', { name: 'Pausar faixa' })).toBeInTheDocument();
  });

  it('freezes while the tab is hidden', () => {
    const report = renderMoving();
    report(true);

    setVisibility('hidden');
    expect(strip()).toHaveAttribute('data-paused');

    setVisibility('visible');
    expect(strip()).not.toHaveAttribute('data-paused');
  });

  it('shows a still list without the loop copy or the pause button when motion is reduced', () => {
    stubMatchMedia(() => false);
    render(<ProductFacts />);

    expect(strip().querySelectorAll('ul')).toHaveLength(1);
    expect(within(strip()).getAllByRole('listitem')).toHaveLength(FACTS.length);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
