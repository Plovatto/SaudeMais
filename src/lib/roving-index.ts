import { canTakeFocus } from './focus';

const keys = {
  horizontal: { next: 'ArrowRight', previous: 'ArrowLeft' },
  vertical: { next: 'ArrowDown', previous: 'ArrowUp' },
};

export function rovingIndex(
  key: string,
  current: number,
  count: number,
  orientation: keyof typeof keys,
): number | undefined {
  const last = count - 1;
  const { next, previous } = keys[orientation];
  if (key === next) return current >= last ? 0 : current + 1;
  if (key === previous) return current <= 0 ? last : current - 1;
  if (key === 'Home') return 0;
  if (key === 'End') return last;
  return undefined;
}

export function moveFocus(
  event: { key: string; currentTarget: HTMLElement; preventDefault: () => void },
  selector: string,
  orientation: keyof typeof keys,
  { check = false } = {},
): void {
  const items = [...event.currentTarget.querySelectorAll<HTMLElement>(selector)].filter(
    (item) => canTakeFocus(item) && !item.hasAttribute('disabled'),
  );
  const next = rovingIndex(
    event.key,
    items.indexOf(document.activeElement as HTMLElement),
    items.length,
    orientation,
  );
  if (next === undefined) return;
  event.preventDefault();
  items[next]?.focus();
  if (check) items[next]?.click();
}
