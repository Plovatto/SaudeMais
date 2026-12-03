import { describe, expect, it } from 'vitest';
import { installMode } from './install';

describe('installMode', () => {
  const browser = { standalone: false, canPrompt: false, iosSafari: false };

  it('hides the option when the app already runs installed', () => {
    expect(installMode({ standalone: true, canPrompt: true, iosSafari: false })).toBe('hidden');
    expect(installMode({ standalone: true, canPrompt: false, iosSafari: true })).toBe('hidden');
  });

  it('offers the install prompt when the browser captured one', () => {
    expect(installMode({ ...browser, canPrompt: true })).toBe('prompt');
    expect(installMode({ ...browser, canPrompt: true, iosSafari: true })).toBe('prompt');
  });

  it('shows the guide on Safari for iPhone and iPad', () => {
    expect(installMode({ ...browser, iosSafari: true })).toBe('guide');
  });

  it('hides the option when nothing can install the app', () => {
    expect(installMode(browser)).toBe('hidden');
  });
});
