import { afterEach, describe, expect, it } from 'vitest';
import { canTakeFocus } from './focus';

describe('canTakeFocus', () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  function mount(html: string): HTMLElement {
    document.body.innerHTML = html;
    return document.querySelector('button')!;
  }

  it('accepts a connected, enabled control', () => {
    expect(canTakeFocus(mount('<button>Ok</button>'))).toBe(true);
  });

  it('rejects nothing, a detached control and a disabled one', () => {
    expect(canTakeFocus(null)).toBe(false);
    expect(canTakeFocus(document.createElement('button'))).toBe(false);
    expect(canTakeFocus(mount('<button disabled>Ok</button>'))).toBe(false);
  });

  it('rejects a control inside a row that is on its way out', () => {
    expect(canTakeFocus(mount('<li inert><button>Ok</button></li>'))).toBe(false);
  });
});
