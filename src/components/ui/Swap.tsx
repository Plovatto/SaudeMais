import { Component, createContext, createRef, type ReactNode } from 'react';
import { cx } from '@lib/cx';
import { MOTION_EASE, MOTION_MS, MOTION_SHIFT, motionAllowed } from '@lib/motion';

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

export interface SwapProps {
  state: string;
  waiting?: boolean;
  children: ReactNode;
}

export const SWAP_ENTER: Keyframe[] = [
  { opacity: 0, transform: `translateY(${MOTION_SHIFT.sm}px)` },
  { opacity: 1, transform: 'none' },
];

export const SwapHoldContext = createContext(false);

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

function float({ node, rect, top, left }: Ghost, box: HTMLElement) {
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
    duration: MOTION_MS.baseExit,
    easing: MOTION_EASE.out,
    fill: 'both',
  });
  const remove = () => {
    node.remove();
    release();
  };
  fade.finished.then(remove, remove);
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
    return { ghosts: previous.waiting ? [] : capture(box) };
  }

  override componentDidUpdate(_props: Readonly<SwapProps>, _state: unknown, snapshot: Snapshot | null) {
    this.last = this.shown().state;
    const box = this.box.current;
    if (!box || !snapshot) return;
    const nodes = [...box.children].filter(
      (child): child is HTMLElement => child instanceof HTMLElement && !child.hasAttribute('data-ghost'),
    );
    nodes.forEach((node) =>
      node.animate(SWAP_ENTER, { duration: MOTION_MS.base, easing: MOTION_EASE.out, fill: 'backwards' }),
    );
    snapshot.ghosts.forEach((ghost) => float(ghost, box));
  }

  override render() {
    return (
      <div ref={this.box} className={cx('contents', this.props.waiting && '*:invisible')}>
        {this.shown().children}
      </div>
    );
  }
}
