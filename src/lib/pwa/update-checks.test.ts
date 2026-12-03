import { afterEach, describe, expect, it, vi } from 'vitest';
import { scheduleUpdateChecks } from './update-checks';

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('scheduleUpdateChecks', () => {
  it('checks every interval and stops after cleanup', () => {
    vi.useFakeTimers();
    const check = vi.fn();
    const stop = scheduleUpdateChecks(check, 1000);

    vi.advanceTimersByTime(3000);
    expect(check).toHaveBeenCalledTimes(3);

    stop();
    vi.advanceTimersByTime(3000);
    expect(check).toHaveBeenCalledTimes(3);
  });

  it('checks when the tab becomes visible again, not when it is hidden', () => {
    const check = vi.fn();
    const stop = scheduleUpdateChecks(check, 60_000);
    const visibility = vi.spyOn(document, 'visibilityState', 'get');

    visibility.mockReturnValue('hidden');
    document.dispatchEvent(new Event('visibilitychange'));
    expect(check).not.toHaveBeenCalled();

    visibility.mockReturnValue('visible');
    document.dispatchEvent(new Event('visibilitychange'));
    expect(check).toHaveBeenCalledOnce();

    stop();
    document.dispatchEvent(new Event('visibilitychange'));
    expect(check).toHaveBeenCalledOnce();
  });
});
