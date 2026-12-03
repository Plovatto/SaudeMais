import { Component, createRef, type ReactNode } from 'react';
import { cascade } from '@lib/cascade';
import { cx } from '@lib/cx';
import { MOTION_EASE, MOTION_MS, motionAllowed } from '@lib/motion';
import { SWAP_ENTER, SwapCascadeContext, SwapHoldContext, swapEnter, swapExit } from './swap-motion';

interface Ghost {
  node: HTMLElement;
  rect: DOMRect;
  top: number;
  left: number;
}

interface Shown {
  state: string;
  children: ReactNode;
}

interface Snapshot {
  ghosts: Ghost[];
  direction: number;
}

export interface SwapProps {
  state: string;
  waiting?: boolean;
  flat?: boolean;
  sequential?: boolean;
  direction?: (from: string, to: string) => number;
  children: ReactNode;
}

function host(box: HTMLElement): HTMLElement | null {
  let parent = box.parentElement;
  while (parent && getComputedStyle(parent).display === 'contents') parent = parent.parentElement;
  return parent;
}

const holds = new WeakMap<HTMLElement, Map<string, number>>();

function holdStyle(
  parent: HTMLElement,
  property: string,
  value: string,
  needed: (style: CSSStyleDeclaration) => boolean,
) {
  const counts = holds.get(parent) ?? new Map<string, number>();
  holds.set(parent, counts);
  const count = counts.get(property) ?? 0;
  if (count === 0 && needed(getComputedStyle(parent))) parent.style.setProperty(property, value);
  counts.set(property, count + 1);
  return () => {
    const left = (counts.get(property) ?? 1) - 1;
    counts.set(property, left);
    if (left === 0) parent.style.removeProperty(property);
  };
}

const anchor = (parent: HTMLElement) =>
  holdStyle(parent, 'position', 'relative', (style) => style.position === 'static');

const clipX = (parent: HTMLElement) =>
  holdStyle(parent, 'overflow-x', 'clip', (style) => style.overflowX === 'visible');

function capture(box: HTMLElement): Ghost[] {
  const parent = host(box);
  const origin = parent?.getBoundingClientRect();
  const top = (origin?.top ?? 0) + (parent?.clientTop ?? 0) - (parent?.scrollTop ?? 0);
  const left = (origin?.left ?? 0) + (parent?.clientLeft ?? 0) - (parent?.scrollLeft ?? 0);
  return [...box.children]
    .filter(
      (child): child is HTMLElement => child instanceof HTMLElement && !child.hasAttribute('data-ghost'),
    )
    .map((child) => {
      const rect = child.getBoundingClientRect();
      return {
        node: child.cloneNode(true) as HTMLElement,
        rect,
        top: rect.top - top,
        left: rect.left - left,
      };
    })
    .filter(({ rect }) => rect.width > 0 && rect.height > 0);
}

function float({ node, rect, top, left }: Ghost, box: HTMLElement, direction: number, duration: number) {
  const parent = host(box);
  if (!parent) return;
  node.dataset.ghost = '';
  node.setAttribute('aria-hidden', 'true');
  node.inert = true;
  node.removeAttribute('id');
  node.querySelectorAll('[id]').forEach((element) => element.removeAttribute('id'));
  Object.assign(node.style, {
    position: 'absolute',
    top: `${top}px`,
    left: `${left}px`,
    width: `${rect.width}px`,
    height: `${rect.height}px`,
    margin: '0',
    pointerEvents: 'none',
    animation: 'none',
  });
  const release = anchor(parent);
  box.append(node);
  const fade = node.animate(swapExit(direction), {
    duration,
    easing: MOTION_EASE.out,
    fill: 'both',
  });
  const remove = () => {
    node.remove();
    release();
  };
  fade.finished.then(remove, remove);
}

const entering = (box: HTMLElement) =>
  [...box.children].filter(
    (child): child is HTMLElement => child instanceof HTMLElement && !child.hasAttribute('data-ghost'),
  );

function fadeIn(box: HTMLElement, delay: number) {
  entering(box).forEach((node) =>
    node.animate(SWAP_ENTER, { duration: MOTION_MS.base, delay, easing: MOTION_EASE.out, fill: 'backwards' }),
  );
}

function slideIn(box: HTMLElement, direction: number, delay: number) {
  const parent = host(box);
  const release = parent ? clipX(parent) : () => undefined;
  const slides = entering(box).map((node) =>
    node.animate(swapEnter(direction), {
      duration: delay ? MOTION_MS.cascade : MOTION_MS.slow,
      delay,
      easing: MOTION_EASE.out,
      fill: 'backwards',
    }),
  );
  Promise.allSettled(slides.map((slide) => slide.finished)).then(release, release);
}

function morphHeight(box: HTMLElement, ghosts: Ghost[]) {
  const [node, ...others] = entering(box);
  const [ghost] = ghosts;
  if (!node || !ghost || others.length > 0 || ghosts.length > 1) return;
  const to = node.offsetHeight;
  const from = ghost.rect.height;
  if (Math.abs(from - to) < 1) return;
  node.animate(
    [
      { height: `${from}px`, overflow: 'clip' },
      { height: `${to}px`, overflow: 'clip' },
    ],
    { duration: MOTION_MS.cascade, easing: MOTION_EASE.inOut },
  );
}

export class Swap extends Component<SwapProps> {
  static override contextType = SwapHoldContext;
  declare context: boolean;

  private readonly box = createRef<HTMLDivElement>();
  private readonly first: Shown = { state: this.props.state, children: this.props.children };
  private last = this.props.state;

  private shown(): Shown {
    return this.context && this.first.state === 'loading' ? this.first : this.props;
  }

  override componentDidMount() {
    this.last = this.shown().state;
  }

  override getSnapshotBeforeUpdate(previous: Readonly<SwapProps>): Snapshot | null {
    const box = this.box.current;
    if (!box || this.last === this.shown().state || !motionAllowed() || typeof box.animate !== 'function')
      return null;
    const direction = Math.sign(this.props.direction?.(this.last, this.shown().state) ?? 0);
    return { ghosts: previous.waiting ? [] : capture(box), direction };
  }

  override componentDidUpdate(_props: Readonly<SwapProps>, _state: unknown, snapshot: Snapshot | null) {
    this.last = this.shown().state;
    const box = this.box.current;
    if (!box || !snapshot) return;
    const sequential = this.props.sequential && snapshot.ghosts.length > 0;
    const start = sequential ? MOTION_MS.fastExit : 0;
    if (snapshot.direction !== 0) {
      slideIn(box, snapshot.direction, start);
      if (sequential) cascade(box, { start });
    } else if (this.props.flat) fadeIn(box, start);
    else cascade(box, { start });
    if (sequential) morphHeight(box, snapshot.ghosts);
    const exit = sequential ? MOTION_MS.fastExit : MOTION_MS.baseExit;
    snapshot.ghosts.forEach((ghost) => float(ghost, box, snapshot.direction, exit));
  }

  override render() {
    return (
      <div ref={this.box} className={cx('contents', this.props.waiting && '*:invisible')}>
        <SwapCascadeContext value={!this.props.flat}>{this.shown().children}</SwapCascadeContext>
      </div>
    );
  }
}
