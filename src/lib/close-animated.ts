import { MOTION_EASE, motionAllowed } from './motion';

function nativeExit(): boolean {
  return typeof CSS === 'undefined' || typeof CSS.supports !== 'function' || CSS.supports('overlay', 'auto');
}

function toMs(value: string): number {
  const amount = Number.parseFloat(value);
  if (!Number.isFinite(amount)) return 0;
  return value.trim().endsWith('ms') ? amount : amount * 1000;
}

const reopened = new WeakSet<HTMLDialogElement>();

export function stopClosing(dialog: HTMLDialogElement) {
  reopened.add(dialog);
  dialog.getAnimations({ subtree: true }).forEach((animation) => {
    if (animation.id === 'close-animated') animation.cancel();
  });
}

export async function closeAnimated(dialog: HTMLDialogElement | null, from?: string): Promise<void> {
  if (!dialog?.open) return;
  reopened.delete(dialog);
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
    id: 'close-animated',
    duration,
    easing: MOTION_EASE.out,
    fill: 'forwards',
  };
  const fade = Number.parseFloat(style.getPropertyValue('--dialog-fade'));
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
