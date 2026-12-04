import { act, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { reportIntersection, stubIntersectionObserver } from '@/test/intersection-observer';
import { stubMatchMedia } from '@/test/match-media';
import { i18n } from '@lib/i18n';
import { MOTION_QUERY } from '@lib/motion';
import { AudienceJourney } from './AudienceJourney';

const TITLE = 'Um app, três jeitos de usar.';

const ROLES = [
  {
    label: 'Paciente',
    role: 'patient',
    caption: 'Marca a consulta em poucos toques e recebe a confirmação.',
  },
  { label: 'Médico', role: 'doctor', caption: 'Vê na agenda do dia quem vem e em que horário.' },
  { label: 'Clínica', role: 'admin', caption: 'Acompanha a ocupação da semana e organiza a equipe.' },
];

const journey = () => within(screen.getByRole('region', { name: TITLE })).getByRole('list');

const stepOf = (label: string) => {
  const step = screen.getByRole('heading', { level: 3, name: label }).closest('li');
  if (!step) throw new Error(`Step for ${label} not found`);
  return step;
};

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
});

describe('audience journey', () => {
  it('tells one appointment through the patient, the doctor and the clinic, in order', () => {
    stubIntersectionObserver();
    stubMatchMedia(() => false);
    render(<AudienceJourney />);

    expect(journey().tagName).toBe('OL');
    expect(
      within(journey())
        .getAllByRole('heading', { level: 3 })
        .map((heading) => heading.textContent),
    ).toEqual(ROLES.map(({ label }) => label));
    for (const { label, role, caption } of ROLES) {
      expect(stepOf(label)).toHaveAttribute('data-role', role);
      expect(within(stepOf(label)).getByText(caption)).toBeInTheDocument();
    }
  });

  it('shows every view in its final state when motion is reduced', () => {
    stubIntersectionObserver();
    stubMatchMedia(() => false);
    render(<AudienceJourney />);

    const patient = within(stepOf('Paciente'));
    expect(patient.getByText('Marina marcou Cardiologia')).toBeInTheDocument();
    expect(patient.getByText('Confirmada')).toBeInTheDocument();
    const doctor = within(stepOf('Médico'));
    expect(doctor.getByText('Próxima').closest('li')).toHaveTextContent('09:30');
    expect(within(stepOf('Clínica')).getByText('128')).toBeInTheDocument();
    for (const { label } of ROLES)
      expect(stepOf(label).querySelector('[inert]')).toHaveAttribute('aria-hidden', 'true');
  });

  it('runs the travelling dot only while the journey is on screen and the tab is visible', () => {
    const observers = stubIntersectionObserver();
    stubMatchMedia((query) => query === MOTION_QUERY);
    render(<AudienceJourney />);
    const watchingJourney = () => observers.filter((observer) => observer.observed.includes(journey()));
    const report = (isIntersecting: boolean) =>
      act(() => reportIntersection(watchingJourney(), isIntersecting));
    expect(journey()).toHaveAttribute('data-paused');

    report(true);
    expect(journey()).not.toHaveAttribute('data-paused');

    setVisibility('hidden');
    expect(journey()).toHaveAttribute('data-paused');
    setVisibility('visible');

    report(false);
    expect(journey()).toHaveAttribute('data-paused');
  });
});
