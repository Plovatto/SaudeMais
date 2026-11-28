import { renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useHasChanged } from './useHasChanged';

describe('useHasChanged', () => {
  it('stays false until the value first differs and then stays true', () => {
    const { result, rerender } = renderHook(({ value }) => useHasChanged(value), {
      initialProps: { value: false },
    });
    expect(result.current).toBe(false);
    rerender({ value: false });
    expect(result.current).toBe(false);
    rerender({ value: true });
    expect(result.current).toBe(true);
    rerender({ value: false });
    expect(result.current).toBe(true);
  });
});
