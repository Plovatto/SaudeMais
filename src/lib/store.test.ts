import { describe, expect, it, vi } from 'vitest';
import { createStore } from './store';

describe('createStore', () => {
  it('holds the value and tells subscribers when it changes', () => {
    const store = createStore(1);
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);

    store.set(2);
    expect(store.get()).toBe(2);
    expect(listener).toHaveBeenCalledOnce();

    unsubscribe();
    store.set(3);
    expect(listener).toHaveBeenCalledOnce();
  });
});
