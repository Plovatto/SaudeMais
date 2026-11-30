import { vi } from 'vitest';

export function fakeMatchMedia(matches: (query: string) => boolean = () => false) {
  return (query: string) => ({
    matches: matches(query),
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  });
}

export function stubMatchMedia(matches?: (query: string) => boolean) {
  vi.stubGlobal('matchMedia', vi.fn(fakeMatchMedia(matches)));
}
