import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LOADER_DELAY_MS, LOADER_MIN_MS } from '@hooks/useDelayedLoading';
import { CASCADE_ENTER } from '@lib/cascade';
import { MOTION_MS, MOTION_QUERY } from '@lib/motion';
import { stubMatchMedia } from '@/test/match-media';
import { AnimatedList } from './AnimatedList';
import { Collapse } from './Collapse';
import { FormAlert } from './FormAlert';
import { Loaded } from './Loaded';
import { Reveal } from './Reveal';
import { StatusChip } from './StatusChip';
import { SuccessCheck } from './SuccessCheck';
import { SwapHoldContext } from './swap-motion';

beforeEach(() => {
  stubMatchMedia((query) => query === MOTION_QUERY);
});

describe('AnimatedList', () => {
  const list = (ids: string[]) => (
    <AnimatedList
      items={ids}
      getKey={(id) => id}
      aria-label="Itens"
      renderItem={(id, state) => <span data-state={state}>{id}</span>}
    />
  );

  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows the first items at once when it should not play an entrance', () => {
    render(<AnimatedList items={['a', 'b']} getKey={(id) => id} appear={false} renderItem={(id) => id} />);
    for (const item of screen.getAllByRole('listitem')) expect(item.className).not.toContain('animate-');
  });

  it('staggers the first items in and keeps them in a list', () => {
    render(list(['a', 'b']));
    const rows = screen.getAllByRole('listitem');
    expect(screen.getByRole('list', { name: 'Itens' })).toBeInTheDocument();
    expect(rows[1]?.className).toContain('animate-row-in');
    expect(rows[1]?.className).toContain('var(--stagger-step)*1');
    expect(rows.every((row) => row.hasAttribute('data-flip'))).toBe(true);
  });

  it('slides a removed item out and stops it from being used while it leaves', () => {
    vi.useFakeTimers();
    const { rerender } = render(list(['a', 'b']));
    rerender(list(['b']));
    const leaving = screen.getByText('a').closest('li');
    expect(leaving?.className).toContain('animate-row-out');
    expect(leaving).toHaveAttribute('inert');

    act(() => {
      vi.advanceTimersByTime(MOTION_MS.baseExit);
    });
    expect(screen.queryByText('a')).not.toBeInTheDocument();
  });

  it('brings a new item in', () => {
    const { rerender } = render(list(['a']));
    rerender(list(['a', 'b']));
    expect(screen.getByText('b')).toHaveAttribute('data-state', 'entering');
  });
});

describe('Loaded', () => {
  const animate = vi.fn(() => ({ finished: new Promise<void>(() => undefined) }));
  const loaded = (when: boolean) => (
    <Loaded when={when} fallback={<p>Carregando</p>}>
      <p>Pronto</p>
    </Loaded>
  );

  beforeEach(() => {
    animate.mockClear();
    Object.defineProperty(Element.prototype, 'animate', { configurable: true, value: animate });
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 320, 40));
  });

  afterEach(() => {
    Reflect.deleteProperty(Element.prototype, 'animate');
    vi.restoreAllMocks();
  });

  it('cross-fades from the fallback to the content when it arrives', () => {
    vi.useFakeTimers();
    const { rerender } = render(loaded(false));
    expect(screen.getByText('Carregando').parentElement).toHaveClass('*:invisible');
    act(() => {
      vi.advanceTimersByTime(LOADER_DELAY_MS);
    });
    expect(screen.getByText('Carregando').parentElement).not.toHaveClass('*:invisible');
    rerender(loaded(true));
    expect(screen.queryByText('Pronto')).not.toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(LOADER_MIN_MS);
    });
    vi.useRealTimers();
    expect(screen.getByText('Pronto')).toBeInTheDocument();
    const ghost = document.querySelector('[data-ghost]');
    expect(ghost).toHaveTextContent('Carregando');
    expect(ghost).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByText('Carregando').closest('[data-ghost]')).toBe(ghost);
    expect(animate).toHaveBeenCalledWith(CASCADE_ENTER, expect.anything());
    expect(animate).toHaveBeenCalledWith([{ opacity: 1 }, { opacity: 0 }], expect.anything());
  });

  it('shows quick content without ever showing the fallback', () => {
    vi.useFakeTimers();
    const { rerender } = render(loaded(false));
    act(() => {
      vi.advanceTimersByTime(LOADER_DELAY_MS - 50);
    });
    rerender(loaded(true));
    vi.useRealTimers();
    expect(screen.getByText('Pronto')).toBeInTheDocument();
    expect(document.querySelector('[data-ghost]')).toBeNull();
  });

  it('does not fade content that was ready from the start', () => {
    render(loaded(true));
    expect(animate).not.toHaveBeenCalled();
    expect(document.querySelector('[data-ghost]')).toBeNull();
  });
});

describe('Collapse', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('reveals content when opened and lets it fold away before removing it', () => {
    vi.useFakeTimers();
    const { rerender } = render(<Collapse open={false}>Detalhes</Collapse>);
    expect(screen.queryByText('Detalhes')).not.toBeInTheDocument();
    rerender(<Collapse open>Detalhes</Collapse>);
    expect(screen.getByText('Detalhes').className).toContain('animate-reveal-down');
    rerender(<Collapse open={false}>Detalhes</Collapse>);
    expect(screen.getByText('Detalhes').closest('[data-leaving]')).toHaveAttribute('inert');
    act(() => {
      vi.advanceTimersByTime(MOTION_MS.base);
    });
    expect(screen.queryByText('Detalhes')).not.toBeInTheDocument();
  });
});

describe('Reveal', () => {
  const growsOpen = (text: string) => screen.getByText(text).parentElement?.className.includes('starting:');
  const reveal = (value: string | null) => (
    <SwapHoldContext value>
      <Reveal value={value}>{(text) => text}</Reveal>
    </SwapHoldContext>
  );

  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows content that is ready as the page settles without growing it open', () => {
    render(reveal('Aviso'));
    expect(growsOpen('Aviso')).toBe(false);
  });

  it('grows content open when it appears later', () => {
    vi.useFakeTimers();
    const { rerender } = render(reveal('Aviso'));
    rerender(reveal(null));
    act(() => {
      vi.advanceTimersByTime(MOTION_MS.base);
    });
    rerender(reveal('Novo aviso'));
    expect(growsOpen('Novo aviso')).toBe(true);
  });
});

describe('SuccessCheck', () => {
  it('names the success and draws the check', () => {
    render(<SuccessCheck label="Consulta agendada" />);
    const check = screen.getByRole('img', { name: 'Consulta agendada' });
    expect(check.querySelector('path')?.getAttribute('class')).toContain('animate-check');
  });
});

describe('FormAlert', () => {
  const animations = (element: HTMLElement) =>
    [...element.classList].filter((name) => name.includes('animate-'));

  it('reveals an error and then shakes it through a single composed animation', () => {
    render(<FormAlert>Senha incorreta</FormAlert>);
    expect(animations(screen.getByRole('alert'))).toEqual(['motion-safe:animate-reveal-shake']);
  });

  it('only reveals the calmer tones', () => {
    render(<FormAlert tone="info">Dica</FormAlert>);
    expect(animations(screen.getByRole('alert'))).toEqual(['motion-safe:animate-reveal-down']);
  });
});

describe('StatusChip', () => {
  it('pops only when its status changes', () => {
    const { rerender } = render(<StatusChip tone="warning">Pendente</StatusChip>);
    expect(screen.getByText('Pendente')).not.toHaveClass('motion-safe:animate-pop');

    rerender(<StatusChip tone="success">Confirmada</StatusChip>);

    expect(screen.getByText('Confirmada')).toHaveClass('motion-safe:animate-pop');
  });

  it('pops again when the status changes back', () => {
    const { rerender } = render(<StatusChip tone="neutral">Inativo</StatusChip>);
    rerender(<StatusChip tone="success">Ativo</StatusChip>);
    const active = screen.getByText('Ativo');

    rerender(<StatusChip tone="neutral">Inativo</StatusChip>);

    expect(screen.getByText('Inativo')).not.toBe(active);
    expect(screen.getByText('Inativo')).toHaveClass('motion-safe:animate-pop');
  });
});
