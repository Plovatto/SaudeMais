import { describe, expect, it } from 'vitest';
import { appShellPath } from './app-shell';

describe('appShellPath', () => {
  it.each([
    ['/', '/index.html'],
    ['/login', '/index.html'],
    ['/paciente/agendamentos', '/index.html'],
    ['/en', '/en/index.html'],
    ['/en/', '/en/index.html'],
    ['/en/patient/bookings', '/en/index.html'],
    ['/entrar', '/index.html'],
  ])('opens %s with %s', (pathname, shell) => {
    expect(appShellPath(pathname)).toBe(shell);
  });
});
