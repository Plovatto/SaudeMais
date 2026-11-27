import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MOTION_MS, MOTION_QUERY } from '@lib/motion';
import { stubMatchMedia } from '@/test/match-media';
import { AnimatedList } from './AnimatedList';
import { Collapse } from './Collapse';
import { FormAlert } from './FormAlert';
import { Loaded } from './Loaded';
import { StatusChip } from './StatusChip';
import { SuccessCheck } from './SuccessCheck';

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
      vi.advanceTimersByTime(MOTION_MS.exit);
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
  it('shows the fallback while loading and fades the content in when it arrives', () => {
    const { rerender } = render(
      <Loaded when={false} fallback={<p>Carregando</p>}>
        <p>Pronto</p>
      </Loaded>,
    );
    expect(screen.getByText('Carregando')).toBeInTheDocument();
    rerender(
      <Loaded when fallback={<p>Carregando</p>}>
        <p>Pronto</p>
      </Loaded>,
    );
    expect(screen.queryByText('Carregando')).not.toBeInTheDocument();
    expect(screen.getByText('Pronto').parentElement?.className).toContain('animate-fade');
  });

  it('does not fade content that was ready from the start', () => {
    render(
      <Loaded when fallback={<p>Carregando</p>}>
        <p>Pronto</p>
      </Loaded>,
    );
    expect(screen.getByText('Pronto').parentElement?.className ?? '').not.toContain('animate-fade');
  });
});

describe('Collapse', () => {
  it('hides closed content and reveals it when opened', () => {
    const { rerender } = render(<Collapse open={false}>Detalhes</Collapse>);
    expect(screen.getByText('Detalhes')).not.toBeVisible();
    rerender(<Collapse open>Detalhes</Collapse>);
    expect(screen.getByText('Detalhes')).toBeVisible();
    expect(screen.getByText('Detalhes').className).toContain('animate-reveal-down');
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
