import { useCallback, useId, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { useDismiss, type DismissReason } from '@hooks/useDismiss';
import { usePresence } from '@hooks/usePresence';
import { MOTION_MS } from '@lib/motion';

export type FloatingSide = 'top' | 'bottom';
export type FloatingAlign = 'start' | 'end';

const VIEWPORT_GAP = 12;

function clipBounds(node: HTMLElement) {
  let left = 0;
  let right = window.innerWidth;
  for (let el = node.parentElement; el && el !== document.body; el = el.parentElement) {
    if (getComputedStyle(el).overflowX === 'visible') continue;
    const box = el.getBoundingClientRect();
    left = Math.max(left, box.left);
    right = Math.min(right, box.right);
  }
  return { left: left + VIEWPORT_GAP, right: right - VIEWPORT_GAP };
}

function alignFor(
  preferred: FloatingAlign,
  box: DOMRect,
  width: number,
  bounds: { left: number; right: number },
) {
  const fitsStart = box.left + width <= bounds.right;
  const fitsEnd = box.right - width >= bounds.left;
  if (preferred === 'start' ? fitsStart : fitsEnd) return preferred;
  if (preferred === 'start' ? fitsEnd : fitsStart) return preferred === 'start' ? 'end' : 'start';
  return bounds.right - box.left >= box.right - bounds.left ? 'start' : 'end';
}

export function useFloating(preferred: FloatingAlign = 'start', exitMs: number = MOTION_MS.fastExit) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const contentId = useId();

  const dismiss = useCallback((reason: DismissReason = 'escape') => {
    setOpen(false);
    if (reason === 'escape') triggerRef.current?.focus();
  }, []);

  useDismiss(rootRef, open, dismiss);
  const presence = usePresence(open, exitMs);

  const [side, setSide] = useState<FloatingSide>('bottom');
  const [room, setRoom] = useState<number | undefined>(undefined);
  const [align, setAlign] = useState<FloatingAlign>(preferred);

  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const root = rootRef.current;
      const panel = document.getElementById(contentId);
      if (!root || !panel) return;
      const box = root.getBoundingClientRect();
      const below = window.innerHeight - box.bottom - VIEWPORT_GAP;
      const above = box.top - VIEWPORT_GAP;
      const next = panel.scrollHeight > below && above > below ? 'top' : 'bottom';
      setSide(next);
      setAlign(alignFor(preferred, box, panel.offsetWidth, clipBounds(root)));
      setRoom(Math.max(0, Math.floor(next === 'top' ? above : below)));
    };
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
    };
  }, [open, contentId, preferred]);

  const placement = {
    side,
    align,
    style: (room === undefined ? {} : { '--floating-room': `${room}px` }) as CSSProperties,
  };

  const triggerProps = {
    ref: triggerRef,
    'aria-expanded': open,
    'aria-controls': open ? contentId : undefined,
  };

  return { open, setOpen, dismiss, rootRef, contentId, triggerProps, placement, presence };
}
