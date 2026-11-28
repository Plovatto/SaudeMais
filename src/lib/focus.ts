export function canTakeFocus(element: Element | null | undefined): element is HTMLElement {
  return (
    element instanceof HTMLElement &&
    element.isConnected &&
    !element.closest('[inert]') &&
    !element.matches(':disabled')
  );
}

export function focusMain(): void {
  document.querySelector<HTMLElement>('main')?.focus();
}
