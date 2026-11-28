import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { closeAnimated, stopClosing } from './close-animated';

function openDialog() {
  const dialog = document.createElement('dialog');
  document.body.append(dialog);
  dialog.setAttribute('open', '');
  const close = vi.fn(() => dialog.removeAttribute('open'));
  dialog.close = close;
  return { dialog, close };
}

function fakeAnimation(finished: Promise<unknown>) {
  return { id: 'close-animated', finished, cancel: vi.fn() } as unknown as Animation;
}

describe('closeAnimated', () => {
  beforeEach(() => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    document.body.replaceChildren();
  });

  it('closes at once where the browser animates the exit itself', async () => {
    vi.stubGlobal('CSS', { supports: () => true });
    const { dialog, close } = openDialog();
    const animate = vi.fn();
    dialog.animate = animate;
    await closeAnimated(dialog);
    expect(close).toHaveBeenCalledOnce();
    expect(animate).not.toHaveBeenCalled();
  });

  it('plays the exit on the dialog and its backdrop before closing elsewhere', async () => {
    vi.stubGlobal('CSS', { supports: () => false });
    const { dialog, close } = openDialog();
    dialog.style.setProperty('--dialog-exit', '180ms');
    dialog.style.setProperty('--dialog-hidden', 'translateY(100%)');
    dialog.style.setProperty('--dialog-fade', '1');
    dialog.style.transform = 'translateY(40px)';
    let finish = () => {};
    const done = new Promise<void>((resolve) => (finish = resolve));
    const animate = vi.fn(() => fakeAnimation(done));
    dialog.animate = animate;

    const closing = closeAnimated(dialog);
    expect(close).not.toHaveBeenCalled();
    expect(animate).toHaveBeenCalledWith(
      [
        { opacity: '1', transform: 'translateY(40px)' },
        { opacity: 1, transform: 'translateY(100%)' },
      ],
      expect.objectContaining({ duration: 180, fill: 'forwards' }),
    );
    expect(animate).toHaveBeenCalledWith(
      [{ opacity: 0 }],
      expect.objectContaining({ duration: 180, pseudoElement: '::backdrop' }),
    );
    finish();
    await closing;
    expect(close).toHaveBeenCalledOnce();
  });

  it('stays open when the exit is cancelled because the dialog opened again', async () => {
    vi.stubGlobal('CSS', { supports: () => false });
    const { dialog, close } = openDialog();
    dialog.style.setProperty('--dialog-exit', '180ms');
    const cancelled = Promise.reject(new DOMException('cancelled', 'AbortError'));
    cancelled.catch(() => {});
    dialog.animate = vi.fn(() => fakeAnimation(cancelled));
    await closeAnimated(dialog);
    expect(close).not.toHaveBeenCalled();
  });

  it('starts the exit from a position the caller already let go of', () => {
    vi.stubGlobal('CSS', { supports: () => false });
    const { dialog } = openDialog();
    dialog.style.setProperty('--dialog-exit', '240ms');
    const animate = vi.fn(() => fakeAnimation(new Promise(() => {})));
    dialog.animate = animate;
    void closeAnimated(dialog, 'translateY(120px)');
    expect(animate).toHaveBeenCalledWith(
      [expect.objectContaining({ transform: 'translateY(120px)' }), expect.anything()],
      expect.anything(),
    );
  });

  it('closes at once when motion is reduced', async () => {
    vi.stubGlobal('CSS', { supports: () => false });
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    const { dialog, close } = openDialog();
    dialog.animate = vi.fn() as typeof dialog.animate;
    await closeAnimated(dialog);
    expect(close).toHaveBeenCalledOnce();
  });

  it('cancels only its own exit animations', () => {
    const { dialog } = openDialog();
    const ownCancel = vi.fn();
    const otherCancel = vi.fn();
    const own = { id: 'close-animated', cancel: ownCancel } as unknown as Animation;
    const other = { id: '', cancel: otherCancel } as unknown as Animation;
    dialog.getAnimations = () => [own, other];
    stopClosing(dialog);
    expect(ownCancel).toHaveBeenCalledOnce();
    expect(otherCancel).not.toHaveBeenCalled();
  });
});
