import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { registerPointerDownAfterDrag } from './pointerDownAfterDrag';

const press = (target: Element, options: { pointerDown: boolean }): void => {
  if (options.pointerDown) {
    target.dispatchEvent(
      new MouseEvent('pointerdown', { bubbles: true, button: 0 }),
    );
  }
  target.dispatchEvent(
    new MouseEvent('mousedown', { bubbles: true, button: 0 }),
  );
};

describe('registerPointerDownAfterDrag', () => {
  let button: HTMLButtonElement;
  let received: Event[];
  let unregister: () => void;
  // Bubble phase, like a react-aria press handler: the helper's own
  // capture-phase listener runs first.
  const record = (e: Event): void => {
    received.push(e);
  };

  beforeEach(() => {
    button = document.createElement('button');
    document.body.appendChild(button);
    received = [];
    document.addEventListener('pointerdown', record);
    unregister = registerPointerDownAfterDrag();
  });

  afterEach(() => {
    unregister();
    document.removeEventListener('pointerdown', record);
    button.remove();
  });

  it('dispatches the missing pointerdown on the mousedown target', () => {
    press(button, { pointerDown: false });

    expect(received).toHaveLength(1);
    expect(received[0].target).toBe(button);
    expect(received[0].type).toBe('pointerdown');
  });

  it('adds nothing when the engine sent its own pointerdown', () => {
    press(button, { pointerDown: true });

    expect(received).toHaveLength(1);
  });

  it('does not count its own pointerdown as the next press', () => {
    press(button, { pointerDown: false });
    press(button, { pointerDown: false });

    expect(received).toHaveLength(2);
  });

  it('ignores a mousedown of another button', () => {
    button.dispatchEvent(
      new MouseEvent('mousedown', { bubbles: true, button: 2 }),
    );

    expect(received).toHaveLength(0);
  });

  it('stops after it is unregistered', () => {
    unregister();
    press(button, { pointerDown: false });

    expect(received).toHaveLength(0);
  });
});
