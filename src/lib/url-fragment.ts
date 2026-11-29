let captured: { pathname: string; params: URLSearchParams } | null = null;

export function captureUrlFragment(): void {
  const { hash, pathname, search } = window.location;
  if (!hash) return;
  captured = { pathname, params: new URLSearchParams(hash.slice(1)) };
  window.history.replaceState(window.history.state, '', `${pathname}${search}`);
}

export function capturedFragment(pathname: string): URLSearchParams | null {
  return captured?.pathname === pathname ? captured.params : null;
}
