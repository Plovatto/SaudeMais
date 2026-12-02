import { MOTION_BLUR, MOTION_EASE, MOTION_MS, MOTION_SHIFT, motionAllowed } from './motion';

export const CASCADE_STEPS = 8;
const CASCADE_EXPAND = 'data-cascade';
const MAX_DEPTH = 6;
const SPLASHING = 'data-splashing';
const SKIPPED = 'dialog, [popover], [data-ghost], [data-vt]';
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

export interface CascadeOptions {
  start?: number;
}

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

function layers(node: HTMLElement, depth: number): HTMLElement[] {
  const children = flatten(node).filter(sized);
  if (children.length === 0 || depth >= MAX_DEPTH) return node.querySelector(FIXED_LAYER) ? [] : [node];
  const [only] = children;
  if (only && children.length === 1) return layers(only, depth + 1);
  return children.flatMap((child) =>
    child.hasAttribute(CASCADE_EXPAND) || child.querySelector(FIXED_LAYER)
      ? layers(child, depth + 1)
      : [child],
  );
}

function readingOrder(targets: HTMLElement[]) {
  return targets
    .map((node) => ({ node, rect: node.getBoundingClientRect() }))
    .filter(({ rect }) => onScreen(rect))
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

export function cascade(root: HTMLElement, { start = 0 }: CascadeOptions = {}): () => void {
  if (!motionAllowed() || typeof root.animate !== 'function') return () => undefined;
  const animations = readingOrder(layers(root, 0)).map(({ node, rect }, index) =>
    node.animate(rect.height > window.innerHeight ? CASCADE_ENTER_TALL : CASCADE_ENTER, {
      duration: MOTION_MS.cascade,
      delay: start + Math.min(index, CASCADE_STEPS - 1) * MOTION_MS.cascadeStep,
      easing: MOTION_EASE.out,
      fill: 'backwards',
    }),
  );
  const release = holdForSplash(animations);
  return () => {
    release();
    animations.forEach((animation) => animation.cancel());
  };
}
