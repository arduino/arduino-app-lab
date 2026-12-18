if (typeof globalThis.DOMRect !== 'function') {
  class DOMRect {
    constructor(
      public x = 0,
      public y = 0,
      public width = 0,
      public height = 0,
    ) {}

    static fromRect(rect: Partial<DOMRectInit> = {}): DOMRect {
      return new DOMRect(rect.x, rect.y, rect.width, rect.height);
    }

    get top(): number {
      return this.y;
    }

    get left(): number {
      return this.x;
    }

    get right(): number {
      return this.x + this.width;
    }

    get bottom(): number {
      return this.y + this.height;
    }

    toJSON(): Record<string, number> {
      const { x, y, width, height, top, left, right, bottom } = this;
      return { x, y, width, height, top, left, right, bottom };
    }
  }

  globalThis.DOMRect = DOMRect as unknown as typeof globalThis.DOMRect;
}

class NoopWorker {
  postMessage = (): void => undefined;
  terminate = (): void => undefined;
  addEventListener = (): void => undefined;
  removeEventListener = (): void => undefined;
}

globalThis.Worker ??= NoopWorker as unknown as typeof Worker;

class NoopResizeObserver {
  observe = (): void => undefined;
  unobserve = (): void => undefined;
  disconnect = (): void => undefined;
}

globalThis.ResizeObserver ??=
  NoopResizeObserver as unknown as typeof ResizeObserver;

class NoopIntersectionObserver extends NoopResizeObserver {
  takeRecords = (): IntersectionObserverEntry[] => [];
}

globalThis.IntersectionObserver ??=
  NoopIntersectionObserver as unknown as typeof IntersectionObserver;
