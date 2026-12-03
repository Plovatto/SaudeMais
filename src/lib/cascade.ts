import { MOTION_BLUR, MOTION_EASE, MOTION_MS, MOTION_SHIFT, motionAllowed } from './motion';

export const CASCADE_STEPS = 18;
const CASCADE_EXPAND = 'data-cascade';
const FRAME = 'frame';
const FRAME_SCALE = 0.97;
const MAX_DEPTH = 10;
const SPLASHING = 'data-splashing';
const OFF = 'off';
const SKIPPED = `dialog, [popover], [data-ghost], [data-vt], [${CASCADE_EXPAND}='${OFF}']`;
const EXIT_STEPS = 4;
const FIXED_LAYER = '[data-vt]';

const rise = (blur: boolean): Keyframe[] => [
  {
    opacity: 0,
    transform: `translateY(${MOTION_SHIFT.lg}px)`,
    ...(blur && { filter: `blur(${MOTION_BLUR}px)` }),
  },
  { opacity: 1, transform: 'none', ...(blur && { filter: 'blur(0px)' }) },
];

export const CASCADE_ENTER = rise(true);
export const CASCADE_ENTER_TALL = rise(false);

export const CASCADE_EXIT: Keyframe[] = [
  { opacity: 1, transform: 'none' },
  { opacity: 0, transform: `translateY(${MOTION_SHIFT.sm}px)` },
];

export const CASCADE_FRAME: Keyframe[] = [
  { opacity: 0, transform: `scale(${FRAME_SCALE})` },
  { opacity: 1, transform: 'none' },
];

export interface CascadeOptions {
  start?: number;
  offscreen?: boolean;
  expand?: string;
}

export interface UncascadeOptions {
  id?: string;
  expand?: string;
}

type Expands = (node: HTMLElement) => boolean;

const expands =
  (selector?: string): Expands =>
  (node) =>
    node.hasAttribute(CASCADE_EXPAND) || (selector !== undefined && node.matches(selector));

function flatten(node: Element): HTMLElement[] {
  return [...node.children].flatMap((child) => {
    if (!(child instanceof HTMLElement) || child.matches(SKIPPED)) return [];
    const style = getComputedStyle(child);
    if (style.display === 'contents') return flatten(child);
    if (style.display === 'none' || style.position === 'fixed') return [];
    return [child];
  });
}

const sized = (node: HTMLElement) => {
  const { width, height } = node.getBoundingClientRect();
  return width > 1 && height > 1;
};

const onScreen = (rect: DOMRect) => rect.bottom > 0 && rect.top < window.innerHeight;

function layers(
  node: HTMLElement,
  depth: number,
  frames: Map<HTMLElement, HTMLElement[]>,
  expanded: Expands,
): HTMLElement[] {
  const children = flatten(node).filter(sized);
  if (children.length === 0 || depth >= MAX_DEPTH) return node.querySelector(FIXED_LAYER) ? [] : [node];
  const [only] = children;
  const inner =
    only && children.length === 1
      ? layers(only, depth + 1, frames, expanded)
      : children.flatMap((child) =>
          expanded(child) || child.querySelector(FIXED_LAYER)
            ? layers(child, depth + 1, frames, expanded)
            : [child],
        );
  if (depth > 0 && node.getAttribute(CASCADE_EXPAND) === FRAME && !inner.includes(node))
    frames.set(node, inner);
  return inner;
}

function readingOrder(targets: HTMLElement[], offscreen: boolean) {
  return targets
    .map((node) => ({ node, rect: node.getBoundingClientRect() }))
    .filter(({ rect }) => offscreen || onScreen(rect))
    .sort((a, b) =>
      Math.abs(a.rect.top - b.rect.top) > MOTION_SHIFT.sm
        ? a.rect.top - b.rect.top
        : a.rect.left - b.rect.left,
    );
}

function holdForSplash(animations: Animation[]): () => void {
  const html = document.documentElement;
  if (!html.hasAttribute(SPLASHING)) return () => undefined;
  animations.forEach((animation) => animation.pause());
  const observer = new MutationObserver(() => {
    if (html.hasAttribute(SPLASHING)) return;
    observer.disconnect();
    animations.forEach((animation) => animation.play());
  });
  observer.observe(html, { attributes: true, attributeFilter: [SPLASHING] });
  return () => observer.disconnect();
}

export function joinCascade(target: HTMLElement, anchor: Element | null, root: Element): () => void {
  if (!motionAllowed() || typeof target.animate !== 'function' || typeof root.getAnimations !== 'function')
    return () => undefined;
  let node = anchor;
  while (node && node !== root && node.getAnimations().length === 0) node = node.parentElement;
  const lead = node && node !== root ? node.getAnimations()[0] : undefined;
  const effect = lead?.effect;
  if (!lead || !(effect instanceof KeyframeEffect)) return () => undefined;
  const follow = target.animate(effect.getKeyframes(), effect.getTiming());
  follow.currentTime = lead.currentTime;
  if (lead.playState === 'paused') follow.pause();
  lead.addEventListener('cancel', () => follow.cancel(), { once: true });
  return () => follow.cancel();
}

export function cascade(
  root: HTMLElement,
  { start = 0, offscreen = false, expand }: CascadeOptions = {},
): () => void {
  if (!motionAllowed() || typeof root.animate !== 'function') return () => undefined;
  const frames = new Map<HTMLElement, HTMLElement[]>();
  const delayOf = (index: number) => start + Math.min(index, CASCADE_STEPS - 1) * MOTION_MS.cascadeStep;
  const ordered = readingOrder(layers(root, 0, frames, expands(expand)), offscreen);
  const animations = ordered.map(({ node, rect }, index) =>
    node.animate(rect.height > window.innerHeight ? CASCADE_ENTER_TALL : CASCADE_ENTER, {
      duration: MOTION_MS.cascade,
      delay: delayOf(index),
      easing: MOTION_EASE.out,
      fill: 'backwards',
    }),
  );
  frames.forEach((inner, frame) => {
    const first = ordered.findIndex(({ node }) => inner.includes(node));
    if (first < 0) return;
    animations.push(
      frame.animate(CASCADE_FRAME, {
        duration: MOTION_MS.cascade,
        delay: Math.max(start, delayOf(first) - MOTION_MS.cascadeStep),
        easing: MOTION_EASE.out,
        fill: 'backwards',
      }),
    );
  });
  const release = holdForSplash(animations);
  return () => {
    release();
    animations.forEach((animation) => animation.cancel());
  };
}

export function uncascade(root: HTMLElement, { id = '', expand }: UncascadeOptions = {}): Animation[] {
  if (!motionAllowed() || typeof root.animate !== 'function') return [];
  const step = MOTION_MS.cascadeStep / EXIT_STEPS;
  return readingOrder(layers(root, 0, new Map(), expands(expand)), false)
    .reverse()
    .map(({ node }, index) => {
      const delay = Math.min(index, EXIT_STEPS) * step;
      return node.animate(CASCADE_EXIT, {
        id,
        duration: MOTION_MS.baseExit - delay,
        delay,
        easing: MOTION_EASE.inOut,
        fill: 'forwards',
      });
    });
}

export function cancelAnimations(root: Element | null | undefined): void {
  root
    ?.getAnimations?.({ subtree: true })
    .filter((animation) => !(animation instanceof CSSTransition))
    .forEach((animation) => animation.cancel());
}
