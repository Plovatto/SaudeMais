import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { stubMatchMedia } from '@/test/match-media';
import { stubPointerEvent } from '@/test/pointer-event';
import { SWIPE_DISTANCE, useSwipeDismiss } from './useSwipeDismiss';

function Card({ onDismiss }: { onDismiss: () => void }) {
  return (
    <div data-testid="card" {...useSwipeDismiss(onDismiss)}>
      <button type="button">Fechar</button>
    </div>
  );
}

const swipe = (element: HTMLElement, to: number, from = 0) => {
  fireEvent.pointerDown(element, { clientX: from, button: 0, pointerId: 1 });
  fireEvent.pointerMove(element, { clientX: to, pointerId: 1 });
  fireEvent.pointerUp(element, { clientX: to, pointerId: 1 });
};

describe('useSwipeDismiss', () => {
  beforeEach(() => {
    stubPointerEvent();
    stubMatchMedia(() => false);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('follows the finger with a transform while dragging', () => {
    render(<Card onDismiss={vi.fn()} />);
    const card = screen.getByTestId('card');
    fireEvent.pointerDown(card, { clientX: 0, button: 0, pointerId: 1 });
    fireEvent.pointerMove(card, { clientX: 30, pointerId: 1 });
    expect(card.style.transform).toBe('translateX(30px)');
  });

  it('dismisses after a long enough swipe either way', () => {
    const onDismiss = vi.fn();
    render(<Card onDismiss={onDismiss} />);
    swipe(screen.getByTestId('card'), -(SWIPE_DISTANCE + 10));
    expect(onDismiss).toHaveBeenCalledOnce();
  });

  it('snaps back after a short swipe', () => {
    const onDismiss = vi.fn();
    render(<Card onDismiss={onDismiss} />);
    const card = screen.getByTestId('card');
    fireEvent.pointerDown(card, { clientX: 0, button: 0, pointerId: 1 });
    fireEvent.pointerMove(card, { clientX: 20, pointerId: 1 });
    fireEvent.pointerUp(card, { clientX: 20, pointerId: 1 });
    expect(onDismiss).not.toHaveBeenCalled();
    expect(card.style.transform).toBe('');
  });

  it('leaves presses on its buttons alone', () => {
    const onDismiss = vi.fn();
    render(<Card onDismiss={onDismiss} />);
    swipe(screen.getByRole('button', { name: 'Fechar' }), 200);
    expect(onDismiss).not.toHaveBeenCalled();
  });
});
