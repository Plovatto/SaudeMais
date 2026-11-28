import { Component, createContext, createRef, type ReactNode } from 'react';
import { MOTION_EASE, MOTION_MS, motionAllowed } from '@lib/motion';
import { revealTree } from '@lib/reveal-tree';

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
}

interface Arrival {
  box: HTMLElement;
  nodes: HTMLElement[];
  ghosts: Ghost[];
}

export interface SwapProps {
  state: string;
  children: ReactNode;
}

export const SWAP_ENTER: Keyframe[] = [
  { opacity: 0, transform: 'translateY(12px) scale(0.985)' },
  { opacity: 1, transform: 'none' },
];

export const SWAP_ENTER_MS = 520;
export const SWAP_WAVE_MS = 45;
const WAVE_MAX = 6;
const GHOST_HOLD_MS = 200;
const REVEAL_LAG_MS = 40;

export const SwapHoldContext = createContext(false);

let wave: Arrival[] = [];

function host(box: HTMLElement): HTMLElement | null {
  let parent = box.parentElement;
  while (parent && getComputedStyle(parent).display === 'contents') parent = parent.parentElement;
  return parent;
}

const anchored = new WeakMap<HTMLElement, number>();

function anchor(parent: HTMLElement) {
  const count = anchored.get(parent) ?? 0;
  if (count === 0 && getComputedStyle(parent).position === 'static') parent.style.position = 'relative';
  anchored.set(parent, count + 1);
  return () => {
    const left = (anchored.get(parent) ?? 1) - 1;
    anchored.set(parent, left);
    if (left === 0) parent.style.removeProperty('position');
  };
}

function capture(box: HTMLElement): Ghost[] {
  const parent = host(box);
  const origin = parent?.getBoundingClientRect();
  const top = (origin?.top ?? 0) + (parent?.clientTop ?? 0);
  const left = (origin?.left ?? 0) + (parent?.clientLeft ?? 0);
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

function float({ node, rect, top, left }: Ghost, box: HTMLElement, delay: number) {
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
  const fade = node.animate([{ opacity: 1 }, { opacity: 0 }], {
    duration: MOTION_MS.exit,
    delay,
    easing: MOTION_EASE.outQuint,
    fill: 'both',
  });
  const remove = () => {
    node.remove();
    release();
  };
  fade.finished.then(remove, remove);
}

function place(arrival: Arrival) {
  const rect = arrival.nodes[0]?.getBoundingClientRect() ?? arrival.ghosts[0]?.rect;
  return rect ? rect.top + rect.left / 4 : 0;
}

function flush() {
  const arrivals = wave.map((arrival) => ({ arrival, at: place(arrival) })).sort((a, b) => a.at - b.at);
  wave = [];
  arrivals.forEach(({ arrival }, index) => {
    const delay = 40 + Math.min(index, WAVE_MAX) * SWAP_WAVE_MS;
    arrival.nodes.forEach((node) => {
      node.animate(SWAP_ENTER, {
        duration: SWAP_ENTER_MS,
        delay,
        easing: MOTION_EASE.spring,
        fill: 'backwards',
      });
      revealTree(node, { start: delay + REVEAL_LAG_MS });
    });
    arrival.ghosts.forEach((ghost) => float(ghost, arrival.box, Math.min(delay, GHOST_HOLD_MS)));
  });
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

  override getSnapshotBeforeUpdate(): Snapshot | null {
    const box = this.box.current;
    if (!box || this.last === this.shown().state || !motionAllowed() || typeof box.animate !== 'function')
      return null;
    return { ghosts: capture(box) };
  }

  override componentDidUpdate(_props: Readonly<SwapProps>, _state: unknown, snapshot: Snapshot | null) {
    this.last = this.shown().state;
    const box = this.box.current;
    if (!box || !snapshot) return;
    const nodes = [...box.children].filter(
      (child): child is HTMLElement => child instanceof HTMLElement && !child.hasAttribute('data-ghost'),
    );
    if (wave.length === 0) queueMicrotask(flush);
    wave.push({ box, nodes, ghosts: snapshot.ghosts });
  }

  override render() {
    return (
      <div ref={this.box} className="contents">
        {this.shown().children}
      </div>
    );
  }
}
