import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { stubMatchMedia } from '@/test/match-media';
import { DESKTOP_QUERY } from '@hooks/useMediaQuery';
import { i18n } from '@lib/i18n';
import { MOTION_QUERY } from '@lib/motion';
import { LANDING_MS } from '../landing-motion';
import { AudienceShowcase } from './AudienceShowcase';

interface Clock {
  finish: () => Promise<void>;
  pause: ReturnType<typeof vi.fn>;
  play: ReturnType<typeof vi.fn>;
  cancel: ReturnType<typeof vi.fn>;
}

function stubClocks(): Clock[] {
  const clocks: Clock[] = [];
  const animate = vi.fn((_frames: Keyframe[], options?: number | KeyframeAnimationOptions) => {
    if (typeof options !== 'object' || options.duration !== LANDING_MS.cycleTabs)
      return { finished: Promise.resolve(), cancel: vi.fn(), pause: vi.fn(), play: vi.fn() };
    let resolve: () => void = () => undefined;
    let reject: (reason: unknown) => void = () => undefined;
    const finished = new Promise<void>((done, fail) => {
      resolve = done;
      reject = fail;
    });
    const settled = finished.catch(() => undefined);
    const clock: Clock = {
      finish: () => {
        resolve();
        return settled;
      },
      pause: vi.fn(),
      play: vi.fn(),
      cancel: vi.fn(() => reject(new DOMException('Aborted', 'AbortError'))),
    };
    clocks.push(clock);
    return { finished, pause: clock.pause, play: clock.play, cancel: clock.cancel };
  });
  Object.defineProperty(Element.prototype, 'animate', { configurable: true, value: animate });
  onTestFinished(() => {
    Reflect.deleteProperty(Element.prototype, 'animate');
  });
  return clocks;
}

const allowMotion = () => stubMatchMedia((query) => query === MOTION_QUERY);

const renderShowcase = () =>
  render(
    <MemoryRouter>
      <AudienceShowcase />
    </MemoryRouter>,
  );

const tab = (name: string) => screen.getByRole('tab', { name });

beforeEach(async () => {
  await i18n.loadNamespaces('landing');
});

afterEach(() => {
  sessionStorage.clear();
});

describe('audience showcase', () => {
  it('follows the tablist pattern', async () => {
    const user = userEvent.setup();
    renderShowcase();

    const list = screen.getByRole('tablist', { name: 'Perfis do Saúde+' });
    expect(
      within(list)
        .getAllByRole('tab')
        .map((item) => item.textContent),
    ).toEqual(['Paciente', 'Médico', 'Clínica']);
    expect(tab('Paciente')).toHaveAttribute('aria-selected', 'true');

    await user.click(tab('Paciente'));
    await user.keyboard('{ArrowRight}');
    expect(tab('Médico')).toHaveFocus();
    expect(tab('Médico')).toHaveAttribute('aria-selected', 'true');

    await user.keyboard('{End}');
    expect(tab('Clínica')).toHaveFocus();
    expect(tab('Clínica')).toHaveAttribute('aria-selected', 'true');

    await user.keyboard('{Home}');
    expect(tab('Paciente')).toHaveFocus();

    await user.keyboard('{ArrowLeft}');
    expect(tab('Clínica')).toHaveFocus();
    expect(tab('Paciente')).toHaveAttribute('tabindex', '-1');

    const panel = screen.getByRole('tabpanel', { name: 'Clínica' });
    expect(tab('Clínica')).toHaveAttribute('aria-controls', panel.id);
    expect(panel).toHaveAttribute('aria-labelledby', tab('Clínica').id);
  });

  it('advances when the progress bar finishes and stops for good after a manual choice', async () => {
    allowMotion();
    const clocks = stubClocks();
    const user = userEvent.setup();
    renderShowcase();

    expect(clocks).toHaveLength(1);
    expect(clocks[0]?.play).toHaveBeenCalled();

    await act(() => clocks[0]?.finish());
    expect(tab('Médico')).toHaveAttribute('aria-selected', 'true');
    expect(clocks).toHaveLength(2);

    await user.click(tab('Clínica'));
    expect(tab('Clínica')).toHaveAttribute('aria-selected', 'true');
    expect(clocks[1]?.cancel).toHaveBeenCalled();

    await act(() => Promise.all(clocks.map((clock) => clock.finish())));
    expect(tab('Clínica')).toHaveAttribute('aria-selected', 'true');
    expect(clocks).toHaveLength(2);
    expect(screen.queryByRole('button', { name: 'Pausar' })).not.toBeInTheDocument();
  });

  it('ends autoplay for the session when an arrow key picks a tab', async () => {
    allowMotion();
    const clocks = stubClocks();
    const user = userEvent.setup();
    renderShowcase();

    act(() => {
      tab('Paciente').focus();
    });
    await user.keyboard('{ArrowRight}');

    expect(tab('Médico')).toHaveAttribute('aria-selected', 'true');
    expect(sessionStorage.getItem('saudemais:v1:landing-audience-manual')).toBe('1');
    expect(clocks[0]?.cancel).toHaveBeenCalled();

    await act(() => Promise.all(clocks.map((clock) => clock.finish())));
    expect(tab('Médico')).toHaveAttribute('aria-selected', 'true');
    expect(clocks).toHaveLength(1);
  });

  it('pauses with the pause button', async () => {
    allowMotion();
    const clocks = stubClocks();
    const user = userEvent.setup();
    renderShowcase();
    const clock = clocks[0];
    expect(clock?.pause).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Pausar' }));

    expect(screen.getByRole('button', { name: 'Retomar' })).toBeInTheDocument();
    expect(clock?.pause).toHaveBeenCalled();
    expect(tab('Paciente')).toHaveAttribute('aria-selected', 'true');

    await user.click(screen.getByRole('button', { name: 'Retomar' }));

    expect(screen.getByRole('button', { name: 'Pausar' })).toBeInTheDocument();
    expect(clock?.play).toHaveBeenCalledTimes(2);
  });

  it('never autoplays when motion is reduced', () => {
    stubMatchMedia(() => false);
    const clocks = stubClocks();
    renderShowcase();

    expect(clocks).toHaveLength(0);
    expect(screen.queryByRole('button', { name: 'Pausar' })).not.toBeInTheDocument();
    expect(tab('Paciente')).toHaveAttribute('aria-selected', 'true');
  });

  it('tells doctors and staff to sign in', async () => {
    const user = userEvent.setup();
    renderShowcase();
    expect(within(screen.getByRole('tabpanel')).queryByRole('link')).not.toBeInTheDocument();

    await user.click(tab('Médico'));

    const panel = screen.getByRole('tabpanel', { name: 'Médico' });
    const link = await within(panel).findByRole('link', { name: 'Entre' });
    expect(link).toHaveAttribute('href', '/login');
    expect(link.closest('p')?.textContent).toBe(
      'O acesso de médicos e da equipe é criado pela clínica. Já tem acesso? Entre.',
    );
  });

  it('shows the area address of the chosen language in the browser mock', async () => {
    await i18n.changeLanguage('en');
    stubMatchMedia((query) => query === DESKTOP_QUERY);
    const user = userEvent.setup();
    renderShowcase();

    await user.click(tab('Doctor'));

    expect(screen.getByText('saudemais.plovatto.dev/en/doctor')).toBeInTheDocument();
  });
});
