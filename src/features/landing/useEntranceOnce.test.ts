import { renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

afterEach(() => {
  vi.resetModules();
});

async function load() {
  const { useEntranceOnce } = await import('./useEntranceOnce');
  return useEntranceOnce;
}

describe('useEntranceOnce', () => {
  it('is true only on the first mount for a key', async () => {
    const useEntranceOnce = await load();
    const first = renderHook(() => useEntranceOnce('hero'));
    expect(first.result.current).toBe(true);
    first.rerender();
    expect(first.result.current).toBe(true);
    first.unmount();
    expect(renderHook(() => useEntranceOnce('hero')).result.current).toBe(false);
  });

  it('tracks each key on its own', async () => {
    const useEntranceOnce = await load();
    renderHook(() => useEntranceOnce('hero')).unmount();
    expect(renderHook(() => useEntranceOnce('other')).result.current).toBe(true);
  });
});
