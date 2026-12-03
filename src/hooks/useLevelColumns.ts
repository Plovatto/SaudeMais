import { useEffect, type RefObject } from 'react';

export const LEVEL_ROW = 'level-row';

const EXTRA = '--row-extra';
const LEAD_HEIGHT = '--lead-height';
const MAX_ROW_EXTRA = 12;
const MAX_COLUMN_EXTRA = 96;

export function rowExtra(gap: number, rows: number) {
  return gap > 0 && gap <= Math.min(MAX_COLUMN_EXTRA, rows * MAX_ROW_EXTRA) ? gap / rows : 0;
}

function measure(column: HTMLElement) {
  const rows = [...column.querySelectorAll<HTMLElement>(`.${LEVEL_ROW}`)].filter(
    (row) => row.offsetHeight > 0,
  ).length;
  const applied = Number.parseFloat(column.style.getPropertyValue(EXTRA)) || 0;
  return { column, rows, applied, natural: column.offsetHeight - applied * rows };
}

function matchLead(first: HTMLElement, second: HTMLElement, sideBySide: boolean) {
  const lead = first.firstElementChild;
  const height = sideBySide && lead instanceof HTMLElement ? `${lead.offsetHeight}px` : '';
  if (second.style.getPropertyValue(LEAD_HEIGHT) === height) return;
  if (height) second.style.setProperty(LEAD_HEIGHT, height);
  else second.style.removeProperty(LEAD_HEIGHT);
}

function level(first: HTMLElement, second: HTMLElement) {
  const sides = [measure(first), measure(second)] as const;
  const [short, tall] = sides[0].natural < sides[1].natural ? sides : [sides[1], sides[0]];
  const sideBySide = first.offsetTop === second.offsetTop;
  matchLead(first, second, sideBySide);
  const extra = sideBySide ? rowExtra(tall.natural - short.natural, short.rows) : 0;
  tall.column.style.removeProperty(EXTRA);
  if (Math.abs(extra - short.applied) * short.rows <= 1) return;
  if (extra) short.column.style.setProperty(EXTRA, `${extra}px`);
  else short.column.style.removeProperty(EXTRA);
}

export function useLevelColumns(grid: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const [first, second] = grid.current?.children ?? [];
    if (!(first instanceof HTMLElement && second instanceof HTMLElement)) return;
    if (typeof ResizeObserver === 'undefined') return;
    let frame = 0;
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => level(first, second));
    });
    observer.observe(first);
    observer.observe(second);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [grid]);
}
