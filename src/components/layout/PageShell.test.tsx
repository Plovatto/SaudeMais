import { render } from '@testing-library/react';
import { StrictMode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MOTION_QUERY } from '@lib/motion';
import { stubMatchMedia } from '@/test/match-media';
import { PAGE_CASCADE_START, PageShell } from './PageShell';

afterEach(() => {
  Reflect.deleteProperty(HTMLElement.prototype, 'animate');
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('PageShell', () => {
  it('builds the page up once, after the old page starts leaving', () => {
    stubMatchMedia((query) => query === MOTION_QUERY);
    const cancel = vi.fn();
    const animate = vi.fn((_keyframes: Keyframe[], _options: KeyframeAnimationOptions) => ({ cancel }));
    Object.defineProperty(HTMLElement.prototype, 'animate', { configurable: true, value: animate });
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 320, 40));

    render(
      <StrictMode>
        <PageShell>
          <header>Título</header>
          <section>Resumo</section>
        </PageShell>
      </StrictMode>,
    );

    const live = animate.mock.calls.length - cancel.mock.calls.length;
    expect(live).toBe(2);
    expect(animate).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ delay: PAGE_CASCADE_START }),
    );
  });
});
