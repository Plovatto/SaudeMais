import { vi } from 'vitest';

export const systemIs = (...languages: string[]) =>
  vi.spyOn(window.navigator, 'languages', 'get').mockReturnValue(languages);
