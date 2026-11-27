import { renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useSettledKey } from './useSettledKey';

describe('useSettledKey', () => {
  it('holds the last settled key while placeholder data is shown', () => {
    const { result, rerender } = renderHook(({ key, settled }) => useSettledKey(key, settled), {
      initialProps: { key: 'page-1', settled: true },
    });
    expect(result.current).toBe('page-1');
    rerender({ key: 'page-2', settled: false });
    expect(result.current).toBe('page-1');
    rerender({ key: 'page-2', settled: true });
    expect(result.current).toBe('page-2');
    rerender({ key: 'page-2', settled: false });
    expect(result.current).toBe('page-2');
  });
});
