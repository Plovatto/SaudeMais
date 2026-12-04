import { render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { stubIntersectionObserver } from '@/test/intersection-observer';
import { stubMatchMedia } from '@/test/match-media';
import { i18n } from '@lib/i18n';
import { MOTION_QUERY } from '@lib/motion';
import { FeatureGrid } from './FeatureGrid';

const FEATURES = [
  'Agende em poucos toques',
  'Resultados de exames',
  'Receita vira lista de remédios',
  'Minha saúde',
  'Avisos no celular',
  'Assistente para tirar dúvidas',
];

const mockOf = (title: string) => {
  const mock = screen.getByRole('heading', { level: 3, name: title }).closest('li')?.querySelector('[inert]');
  if (!(mock instanceof HTMLElement)) throw new Error(`Mock for ${title} not found`);
  return mock;
};

function expectCompleteScreens() {
  const booking = within(mockOf('Agende em poucos toques'));
  expect(booking.getByText('Cardiologia')).toBeInTheDocument();
  expect(booking.getByText('11')).toBeInTheDocument();
  expect(booking.getByText('09:30')).toBeInTheDocument();
  expect(within(mockOf('Resultados de exames')).getByText('168 mg/dL')).toBeInTheDocument();
  expect(within(mockOf('Receita vira lista de remédios')).getByText('Atorvastatina')).toBeInTheDocument();
  expect(within(mockOf('Minha saúde')).getByText('Alergia a dipirona')).toBeInTheDocument();
  const notices = within(mockOf('Avisos no celular'));
  expect(notices.getByText('Consulta amanhã às 09:30')).toBeInTheDocument();
  expect(notices.getByText('Hora do remédio: Losartana 50 mg')).toBeInTheDocument();
  const assistant = within(mockOf('Assistente para tirar dúvidas'));
  expect(assistant.getByText('O que é hemograma?')).toBeInTheDocument();
  expect(
    assistant.getByText('É um exame de sangue que avalia glóbulos vermelhos, brancos e plaquetas.'),
  ).toBeInTheDocument();
}

beforeEach(async () => {
  await i18n.loadNamespaces('landing');
  stubIntersectionObserver();
});

describe('feature grid', () => {
  it('lists the six features in an even grid with a description for each screen', () => {
    stubMatchMedia(() => false);
    render(<FeatureGrid />);

    const section = screen.getByRole('region', { name: 'Feito para o dia a dia da sua saúde.' });
    expect(
      within(section)
        .getAllByRole('heading', { level: 3 })
        .map((heading) => heading.textContent),
    ).toEqual(FEATURES);
    for (const title of FEATURES) expect(mockOf(title)).toHaveAttribute('aria-hidden', 'true');
    expect(within(section).getByText('Recursos')).toBeInTheDocument();
  });

  it('shows every screen complete when motion is reduced', () => {
    stubMatchMedia(() => false);
    render(<FeatureGrid />);

    expectCompleteScreens();
  });

  it('shows every screen complete from the start when motion is allowed, with no timers', () => {
    vi.useFakeTimers();
    stubMatchMedia((query) => query === MOTION_QUERY);
    render(<FeatureGrid />);

    expectCompleteScreens();
    expect(vi.getTimerCount()).toBe(0);
    vi.useRealTimers();
  });
});
