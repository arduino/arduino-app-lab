// The context menu needs DOMRect and ResizeObserver, and CodeMirror measures a selection with
// Range.getClientRects; jsdom defines none of them. Import this before rendering a Console in a test.
class FakeDOMRect {
  static fromRect(): FakeDOMRect {
    return new FakeDOMRect();
  }
  x = 0;
  y = 0;
  width = 0;
  height = 0;
  top = 0;
  right = 0;
  bottom = 0;
  left = 0;
}

class FakeResizeObserver {
  observe = (): void => undefined;
  unobserve = (): void => undefined;
  disconnect = (): void => undefined;
}

globalThis.DOMRect ??= FakeDOMRect as unknown as typeof DOMRect;
globalThis.ResizeObserver ??=
  FakeResizeObserver as unknown as typeof ResizeObserver;

Range.prototype.getClientRects ??= (): DOMRectList =>
  [] as unknown as DOMRectList;
Range.prototype.getBoundingClientRect ??= (): DOMRect =>
  new FakeDOMRect() as unknown as DOMRect;
