import { renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useIncreaseCount } from './useIncreaseCount';

describe('useIncreaseCount', () => {
  it('counts only the times the value goes up', () => {
    const { result, rerender } = renderHook(({ value }) => useIncreaseCount(value), {
      initialProps: { value: 0 },
    });
    expect(result.current).toBe(0);
    rerender({ value: 2 });
    expect(result.current).toBe(1);
    rerender({ value: 1 });
    expect(result.current).toBe(1);
    rerender({ value: 1 });
    expect(result.current).toBe(1);
    rerender({ value: 3 });
    expect(result.current).toBe(2);
  });

  it('keeps a value that is not a number steady instead of re-rendering forever', () => {
    const { result, rerender } = renderHook(({ value }) => useIncreaseCount(value), {
      initialProps: { value: Number.NaN },
    });
    rerender({ value: Number.NaN });
    expect(result.current).toBe(0);
  });
});
