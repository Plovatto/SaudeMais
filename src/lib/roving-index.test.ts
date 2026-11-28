import { afterEach, describe, expect, it, vi } from 'vitest';
import { moveFocus } from './roving-index';

describe('moveFocus', () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  function press(key: string, root: HTMLElement) {
    const preventDefault = vi.fn();
    moveFocus({ key, currentTarget: root, preventDefault }, '[role="radio"]', 'vertical');
    return preventDefault;
  }

  it('moves between items and skips the ones that cannot take focus', () => {
    document.body.innerHTML = `
      <div id="root">
        <button role="radio">A</button>
        <div data-ghost inert><button role="radio">Ghost</button></div>
        <button role="radio" disabled>Off</button>
        <button role="radio">B</button>
      </div>`;
    const root = document.getElementById('root')!;
    const [first, , , last] = root.querySelectorAll<HTMLElement>('[role="radio"]');
    first!.focus();

    expect(press('ArrowDown', root)).toHaveBeenCalled();
    expect(last).toHaveFocus();

    press('ArrowDown', root);
    expect(first).toHaveFocus();
  });

  it('ignores keys that do not move', () => {
    document.body.innerHTML = '<div id="root"><button role="radio">A</button></div>';

    expect(press('Enter', document.getElementById('root')!)).not.toHaveBeenCalled();
  });
});
