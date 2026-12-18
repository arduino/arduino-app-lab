let dispatching = false;

function createPointerDown(source: MouseEvent): Event {
  const init: PointerEventInit = {
    bubbles: true,
    cancelable: true,
    composed: true,
    pointerId: 1,
    pointerType: 'mouse',
    isPrimary: true,
    // react-aria reads a 1x1 pointer with no pressure as a virtual click and
    // ignores it, so a real-looking size and pressure are needed.
    width: 2,
    height: 2,
    pressure: 0.5,
    button: source.button,
    buttons: source.buttons,
    clientX: source.clientX,
    clientY: source.clientY,
    screenX: source.screenX,
    screenY: source.screenY,
    ctrlKey: source.ctrlKey,
    shiftKey: source.shiftKey,
    altKey: source.altKey,
    metaKey: source.metaKey,
  };

  return typeof PointerEvent === 'function'
    ? new PointerEvent('pointerdown', init)
    : new MouseEvent('pointerdown', init);
}

/**
 * WebKit (macOS and Linux) sends no pointercancel when an HTML5 drag starts, and
 * it then withholds the pointerdown of the next press. react-aria starts a press
 * on pointerdown, so the first click after a drag inside the app does nothing:
 * a dialog's close button needs two clicks. When a mousedown arrives with no
 * pointerdown before it, this dispatches the missing pointerdown on the same
 * target, so the press starts as it would on any other engine.
 *
 * Returns a function that removes the listeners.
 */
export function registerPointerDownAfterDrag(): () => void {
  let pointerDownSeen = false;

  const onPointerDown = (): void => {
    if (!dispatching) {
      pointerDownSeen = true;
    }
  };

  const onMouseDown = (event: MouseEvent): void => {
    const missed = !pointerDownSeen;
    pointerDownSeen = false;

    if (!missed || event.button !== 0 || !event.target) {
      return;
    }

    dispatching = true;
    try {
      event.target.dispatchEvent(createPointerDown(event));
    } finally {
      dispatching = false;
    }
  };

  document.addEventListener('pointerdown', onPointerDown, true);
  document.addEventListener('mousedown', onMouseDown, true);

  return () => {
    document.removeEventListener('pointerdown', onPointerDown, true);
    document.removeEventListener('mousedown', onMouseDown, true);
  };
}
