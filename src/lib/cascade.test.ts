import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { stubMatchMedia } from '@/test/match-media';
import { CASCADE_ENTER, CASCADE_ENTER_TALL, CASCADE_STEPS, cancelAnimations, cascade } from './cascade';
import { MOTION_MS, MOTION_QUERY } from './motion';

interface FakeAnimation {
  pause: ReturnType<typeof vi.fn>;
  play: ReturnType<typeof vi.fn>;
  cancel: ReturnType<typeof vi.fn>;
}

const animations: { node: Element; keyframes: Keyframe[]; options: KeyframeAnimationOptions }[] = [];
const created: FakeAnimation[] = [];

function animate(this: Element, keyframes: Keyframe[], options: KeyframeAnimationOptions) {
  animations.push({ node: this, keyframes, options });
  const animation = { pause: vi.fn(), play: vi.fn(), cancel: vi.fn() };
  created.push(animation);
  return animation;
}

function box(top: number, height = 40, left = 0) {
  return new DOMRect(left, top, 320, height);
}

function mount(html: string): HTMLElement {
  document.body.innerHTML = `<div id="root">${html}</div>`;
  return document.getElementById('root') as HTMLElement;
}

const animated = () => animations.map(({ node }) => node.id);

beforeEach(() => {
  stubMatchMedia((query) => query === MOTION_QUERY);
  Object.defineProperty(HTMLElement.prototype, 'animate', { configurable: true, value: animate });
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    const { top = '0', height = '40', left = '0' } = this.dataset;
    return box(Number(top), Number(height), Number(left));
  });
});

afterEach(() => {
  animations.length = 0;
  created.length = 0;
  document.body.innerHTML = '';
  delete document.documentElement.dataset.splashing;
  Reflect.deleteProperty(HTMLElement.prototype, 'animate');
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('cascade', () => {
  it('does nothing when motion is reduced', () => {
    stubMatchMedia(() => false);
    cascade(mount('<p id="a"></p><p id="b"></p>'));
    expect(animations).toHaveLength(0);
  });

  it('walks through single wrappers and staggers the sections in reading order', () => {
    const root = mount(`
      <div><section>
        <article id="lower" data-top="200"></article>
        <article id="upper" data-top="0"></article>
        <article id="right" data-top="200" data-left="400"></article>
      </section></div>
    `);

    cascade(root, { start: 50 });

    expect(animated()).toEqual(['upper', 'lower', 'right']);
    expect(animations.map(({ options }) => options.delay)).toEqual([
      50,
      50 + MOTION_MS.cascadeStep,
      50 + MOTION_MS.cascadeStep * 2,
    ]);
    expect(animations[0]?.keyframes).toBe(CASCADE_ENTER);
    expect(animations[0]?.options).toMatchObject({ duration: MOTION_MS.cascade, fill: 'backwards' });
  });

  it('skips hidden, off-screen, fixed and overlay layers', () => {
    const root = mount(`
      <h1 id="title" data-height="1"></h1>
      <p id="a"></p>
      <p id="b"></p>
      <p id="below" data-top="5000"></p>
      <p id="gone" style="display: none"></p>
      <p id="fixed" style="position: fixed"></p>
      <dialog id="dialog"></dialog>
      <div id="bar" data-vt="cta"></div>
    `);

    cascade(root);

    expect(animated()).toEqual(['a', 'b']);
  });

  it('looks through display contents wrappers', () => {
    cascade(mount('<div style="display: contents"><p id="a"></p><p id="b" data-top="50"></p></div>'));
    expect(animated()).toEqual(['a', 'b']);
  });

  it('opens marked containers and never moves a block that holds a fixed layer', () => {
    const root = mount(`
      <div data-cascade><p id="card-a"></p><p id="card-b" data-top="60"></p></div>
      <div><p id="form" data-top="120"></p><p id="bar-host" data-top="180"><span data-vt="cta"></span></p></div>
      <p id="last" data-top="300"></p>
    `);

    cascade(root);

    expect(animated()).toEqual(['card-a', 'card-b', 'form', 'last']);
  });

  it('caps the delay so long pages do not keep building up', () => {
    const items = Array.from(
      { length: CASCADE_STEPS + 6 },
      (_, i) => `<p id="i${i}" data-top="${i * 10}"></p>`,
    ).join('');
    cascade(mount(items));
    const last = animations.at(-1)?.options.delay;
    expect(last).toBe((CASCADE_STEPS - 1) * MOTION_MS.cascadeStep);
  });

  it('keeps blur off blocks taller than the screen', () => {
    cascade(mount(`<p id="tall" data-height="${window.innerHeight + 1}"></p><p id="short"></p>`));
    expect(animations.find(({ node }) => node.id === 'tall')?.keyframes).toBe(CASCADE_ENTER_TALL);
  });

  it('waits for the splash screen to leave before playing', async () => {
    document.documentElement.dataset.splashing = '';
    cascade(mount('<p id="a"></p><p id="b"></p>'));
    expect(created.every((animation) => animation.pause.mock.calls.length === 1)).toBe(true);

    delete document.documentElement.dataset.splashing;
    await Promise.resolve();

    expect(created.every((animation) => animation.play.mock.calls.length === 1)).toBe(true);
  });

  it('cancels its animations when cleaned up', () => {
    const stop = cascade(mount('<p id="a"></p><p id="b"></p>'));
    stop();
    expect(created.every((animation) => animation.cancel.mock.calls.length === 1)).toBe(true);
  });
});

describe('cancelAnimations', () => {
  it('cancels what runs inside a block but lets color transitions finish', () => {
    class FakeTransition {
      cancel = vi.fn();
    }
    vi.stubGlobal('CSSTransition', FakeTransition);
    const root = mount('<p id="a"></p>');
    const transition = new FakeTransition();
    const entrance = { cancel: vi.fn() };
    const getAnimations = vi.fn(() => [transition, entrance]);
    Object.defineProperty(root, 'getAnimations', { configurable: true, value: getAnimations });

    cancelAnimations(root);

    expect(getAnimations).toHaveBeenCalledWith({ subtree: true });
    expect(entrance.cancel).toHaveBeenCalledOnce();
    expect(transition.cancel).not.toHaveBeenCalled();
  });

  it('does nothing without a block or animation support', () => {
    expect(() => cancelAnimations(null)).not.toThrow();
    expect(() => cancelAnimations(mount('<p id="a"></p>'))).not.toThrow();
  });
});
