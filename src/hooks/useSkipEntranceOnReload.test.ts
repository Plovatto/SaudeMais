import { renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { resetReloadEntranceForTests, useSkipEntranceOnReload } from './useSkipEntranceOnReload';

describe('useSkipEntranceOnReload', () => {
  it('skips only the first mount after a reload', () => {
    resetReloadEntranceForTests(true);
    expect(renderHook(() => useSkipEntranceOnReload()).result.current).toBe(true);
    expect(renderHook(() => useSkipEntranceOnReload()).result.current).toBe(false);
  });

  it('keeps the entrance on a regular visit', () => {
    resetReloadEntranceForTests(false);
    expect(renderHook(() => useSkipEntranceOnReload()).result.current).toBe(false);
  });
});
