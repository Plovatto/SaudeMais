import { MOTION_EASE, motionAllowed } from './motion';

export interface RevealOptions {
  start?: number;
  skip?: string;
}

type Kind = 'block' | 'control';

const UNITS = [
  'section',
  'article',
  'li',
  'tr',
  'a',
  'button',
  'input',
  'textarea',
  'select',
  '[role="combobox"]',
  '[role="tab"]',
  '[data-reveal]',
  '[class*="shadow-card"]',
  '[class*="shadow-raised"]',
].join(',');

const CONTROLS = new Set(['A', 'BUTTON', 'INPUT', 'TEXTAREA', 'SELECT', 'LABEL']);

const FROM: Record<Kind, Keyframe> = {
  block: { opacity: 0, transform: 'translateY(16px) scale(0.98)' },
  control: { opacity: 0, transform: 'translateY(8px) scale(0.92)' },
};

const EASING: Record<Kind, string> = {
  block: MOTION_EASE.spring,
  control: MOTION_EASE.spring,
};

export const REVEAL_MS = 520;
const CALM_MS = 200;
export const REVEAL_STEP_MS = 26;
const NEST_GAP_MS = 40;
const MAX_DELAY_MS = 460;
const WAVE_SPAN_MS = 300;
const WAVE_ACROSS_MS = 120;
const MAX_UNITS = 56;
const BAND_PX = 24;
const SAFETY_MS = 6000;
const ENTRANCES = new Set(['rise', 'row-in', 'enter', 'page-in', 'fade']);
const ENTRANCE_CLASSES = [...ENTRANCES].map((name) => `[class*="animate-${name}"]`).join(',');

const kindOf = (element: Element): Kind =>
  CONTROLS.has(element.tagName) ||
  element.getAttribute('role') === 'tab' ||
  element.getAttribute('role') === 'combobox'
    ? 'control'
    : 'block';

function eligible(element: HTMLElement | SVGElement, skip: string | undefined): boolean {
  if (element.closest('[data-ghost],[data-no-reveal],[inert]')) return false;
  if (skip && element.closest(skip)) return false;
  const wrapper = element.parentElement?.closest('a,button,label,[role="combobox"],[role="tab"]');
  if (wrapper) return false;
  const parent = element.parentElement;
  if (element.tagName !== 'LI' && element.tagName !== 'TR' && parent?.closest('li,tr')) return false;
  if (CONTROLS.has(element.tagName) && parent?.tagName === 'LI' && parent.childElementCount === 1)
    return false;
  return true;
}

const playing = new WeakMap<Element, Animation>();

function animateFrom(element: Element, kind: Kind, delay: number): Animation {
  playing.get(element)?.cancel();
  const style = getComputedStyle(element);
  const to: Keyframe = {
    opacity: style.opacity,
    transform: style.transform === 'none' ? 'none' : style.transform,
  };
  const animation = element.animate([FROM[kind], to], {
    duration: REVEAL_MS,
    delay,
    easing: EASING[kind],
    fill: 'backwards',
  });
  playing.set(element, animation);
  return animation;
}

export function revealTree(root: HTMLElement, { start: offset = 0, skip }: RevealOptions = {}): () => void {
  if (typeof root.animate !== 'function') return () => undefined;
  if (!motionAllowed()) {
    root.animate([{ opacity: 0 }, { opacity: 1 }], { duration: CALM_MS, easing: 'ease-out' });
    return () => undefined;
  }
  const start = offset;
  const fold = window.innerHeight;
  const units = [...root.querySelectorAll<HTMLElement>(UNITS)]
    .filter((element) => eligible(element, skip))
    .map((element) => ({ element, rect: element.getBoundingClientRect() }))
    .filter(({ rect }) => rect.width > 0 && rect.height > 0)
    .slice(0, MAX_UNITS);
  const visible = units
    .filter(({ rect }) => rect.top < fold)
    .sort(
      (a, b) =>
        Math.round(a.rect.top / BAND_PX) - Math.round(b.rect.top / BAND_PX) || a.rect.left - b.rect.left,
    );
  const below = units.filter(({ rect }) => rect.top >= fold);

  if (typeof root.getAnimations === 'function')
    [root, ...root.querySelectorAll<HTMLElement>(ENTRANCE_CLASSES)]
      .filter((element) => element.matches(ENTRANCE_CLASSES))
      .flatMap((element) => element.getAnimations())
      .filter((animation) => animation instanceof CSSAnimation && ENTRANCES.has(animation.animationName))
      .forEach((animation) => animation.cancel());

  const delays = new Map<Element, number>();
  const area = root.getBoundingClientRect();
  const wide = Math.max(window.innerWidth, 1);
  visible.forEach(({ element, rect }) => {
    let ancestor = element.parentElement?.closest(UNITS);
    while (ancestor && !delays.has(ancestor) && root.contains(ancestor))
      ancestor = ancestor.parentElement?.closest(UNITS);
    const after = ancestor ? (delays.get(ancestor) ?? 0) + NEST_GAP_MS : 0;
    const wave =
      (Math.max(rect.top - Math.max(area.top, 0), 0) / fold) * WAVE_SPAN_MS +
      (Math.max(rect.left - area.left, 0) / wide) * WAVE_ACROSS_MS;
    const delay = start + Math.min(Math.max(wave, after), MAX_DELAY_MS);
    delays.set(element, delay);
    animateFrom(element, kindOf(element), delay);
  });

  const waiting = new Map<Element, Animation>();
  below.forEach(({ element }) => {
    const animation = animateFrom(element, kindOf(element), 0);
    animation.pause();
    waiting.set(element, animation);
  });

  const release = (elements: Element[]) => {
    elements.forEach((element, index) => {
      const animation = waiting.get(element);
      if (!animation) return;
      waiting.delete(element);
      observer?.unobserve(element);
      animation.effect?.updateTiming({ delay: Math.min(index * REVEAL_STEP_MS * 2, MAX_DELAY_MS / 2) });
      animation.play();
    });
  };

  const observer =
    waiting.size > 0 && typeof IntersectionObserver === 'function'
      ? new IntersectionObserver(
          (entries) => release(entries.filter((entry) => entry.isIntersecting).map((entry) => entry.target)),
          { rootMargin: '0px 0px -8% 0px' },
        )
      : undefined;
  waiting.forEach((_animation, element) => observer?.observe(element));
  if (!observer) release([...waiting.keys()]);
  const safety = setTimeout(() => release([...waiting.keys()]), SAFETY_MS);

  return () => {
    clearTimeout(safety);
    observer?.disconnect();
    waiting.forEach((animation) => animation.cancel());
    waiting.clear();
  };
}

export function revealOnMount(skip?: string) {
  return (element: HTMLElement | null) => {
    if (!element) return;
    return revealTree(element, skip ? { skip } : {});
  };
}
