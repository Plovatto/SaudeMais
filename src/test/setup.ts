import '@testing-library/jest-dom/vitest';
import { cleanup, configure } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';
import { initI18n } from '@lib/i18n';
import { acknowledgeSessionEnd } from '@lib/auth/session';
import { clearToken } from '@lib/auth/token-store';
import { fakeMatchMedia } from './match-media';

configure({ asyncUtilTimeout: 3000 });

beforeEach(async () => {
  await initI18n('pt');
});

if (typeof window.matchMedia !== 'function') {
  Object.assign(window, { matchMedia: fakeMatchMedia() });
}

if (!('scrollIntoView' in Element.prototype)) {
  Object.assign(Element.prototype, { scrollIntoView: () => undefined });
}

if (!('showModal' in HTMLDialogElement.prototype)) {
  Object.assign(HTMLDialogElement.prototype, {
    showModal(this: HTMLDialogElement) {
      this.setAttribute('open', '');
      this.querySelector<HTMLElement>('[autofocus], button, input, select, textarea, [href]')?.focus();
    },
    close(this: HTMLDialogElement) {
      if (!this.hasAttribute('open')) return;
      this.removeAttribute('open');
      this.dispatchEvent(new Event('close'));
    },
  });
}

afterEach(() => {
  cleanup();
  clearToken();
  acknowledgeSessionEnd();
  vi.unstubAllGlobals();
});
