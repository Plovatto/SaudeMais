import { cascade, uncascade } from './cascade';
import { MOTION_EASE, MOTION_MS, motionAllowed } from './motion';

const CLOSING = 'close-animated';
const PARTS = 'form, fieldset';

function nativeExit(): boolean {
  return typeof CSS === 'undefined' || typeof CSS.supports !== 'function' || CSS.supports('overlay', 'auto');
}

function toMs(value: string): number {
  const amount = Number.parseFloat(value);
  if (!Number.isFinite(amount)) return 0;
  return value.trim().endsWith('ms') ? amount : amount * 1000;
}

const reopened = new WeakSet<HTMLDialogElement>();

function cancelClosing(dialog: HTMLDialogElement) {
  dialog.getAnimations({ subtree: true }).forEach((animation) => {
    if (animation.id === CLOSING) animation.cancel();
  });
}

export function stopClosing(dialog: HTMLDialogElement) {
  reopened.add(dialog);
  cancelClosing(dialog);
}

const fadeOf = (style: CSSStyleDeclaration) => Number.parseFloat(style.getPropertyValue('--dialog-fade'));

export function enterContent(dialog: HTMLDialogElement): () => void {
  if (typeof dialog.getAnimations !== 'function') return () => undefined;
  cancelClosing(dialog);
  return cascade(dialog, { start: MOTION_MS.fast, offscreen: true, expand: PARTS });
}

function leaveContent(dialog: HTMLDialogElement) {
  if (fadeOf(getComputedStyle(dialog)) !== 0) return;
  const animations = uncascade(dialog, { id: CLOSING, expand: PARTS });
  void Promise.allSettled(animations.map((animation) => animation.finished)).then(() => {
    if (!dialog.open) animations.forEach((animation) => animation.cancel());
  });
}

export async function closeAnimated(dialog: HTMLDialogElement | null, from?: string): Promise<void> {
  if (!dialog?.open) return;
  reopened.delete(dialog);
  leaveContent(dialog);
  if (nativeExit() || !motionAllowed() || typeof dialog.animate !== 'function') {
    dialog.close();
    return;
  }
  const style = getComputedStyle(dialog);
  const duration = toMs(style.getPropertyValue('--dialog-exit'));
  if (duration === 0) {
    dialog.close();
    return;
  }
  const timing: KeyframeAnimationOptions = {
    id: CLOSING,
    duration,
    easing: style.getPropertyValue('--dialog-ease').trim() || MOTION_EASE.out,
    fill: 'forwards',
  };
  const fade = fadeOf(style);
  const animations = [
    dialog.animate(
      [
        { opacity: style.opacity || '1', transform: from || style.transform || 'none' },
        {
          opacity: Number.isFinite(fade) ? fade : 0,
          transform: style.getPropertyValue('--dialog-hidden').trim() || 'none',
        },
      ],
      timing,
    ),
  ];
  try {
    animations.push(dialog.animate([{ opacity: 0 }], { ...timing, pseudoElement: '::backdrop' }));
  } catch {
    dialog.classList.add('closing');
  }
  try {
    await Promise.all(animations.map((animation) => animation.finished));
  } catch {
    dialog.classList.remove('closing');
    return;
  }
  if (reopened.has(dialog)) {
    dialog.classList.remove('closing');
    animations.forEach((animation) => animation.cancel());
    return;
  }
  dialog.close();
  dialog.classList.remove('closing');
  animations.forEach((animation) => animation.cancel());
}
