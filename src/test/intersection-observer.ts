import { vi } from 'vitest';

type Callback = (entries: Partial<IntersectionObserverEntry>[]) => void;

export type FakeObserver = {
  callback: Callback;
  options: IntersectionObserverInit | undefined;
  observed: Element[];
  disconnect: ReturnType<typeof vi.fn>;
  unobserve: ReturnType<typeof vi.fn>;
};

export function stubIntersectionObserver() {
  const instances: FakeObserver[] = [];
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      readonly state: FakeObserver;
      constructor(callback: Callback, options?: IntersectionObserverInit) {
        this.state = {
          callback,
          options,
          observed: [],
          disconnect: vi.fn(),
          unobserve: vi.fn(),
        };
        instances.push(this.state);
      }
      observe(element: Element) {
        this.state.observed.push(element);
      }
      unobserve(element: Element) {
        this.state.unobserve(element);
      }
      disconnect() {
        this.state.disconnect();
      }
    },
  );
  return instances;
}

export function reportIntersection(observers: readonly FakeObserver[], isIntersecting: boolean) {
  for (const observer of observers)
    observer.callback(observer.observed.map((target) => ({ isIntersecting, target })));
}
