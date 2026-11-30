export function revealInRow(row: HTMLElement, item: Element | null | undefined): void {
  if (!item) return;
  const bounds = row.getBoundingClientRect();
  const box = item.getBoundingClientRect();
  if (box.right - box.left > bounds.right - bounds.left) {
    const rtl = getComputedStyle(row).direction === 'rtl';
    row.scrollLeft += rtl ? box.right - bounds.right : box.left - bounds.left;
  } else if (box.left < bounds.left) row.scrollLeft -= bounds.left - box.left;
  else if (box.right > bounds.right) row.scrollLeft += box.right - bounds.right;
}
