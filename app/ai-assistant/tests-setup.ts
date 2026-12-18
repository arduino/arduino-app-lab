// Vitest setup for @bcmi-labs/app-lab-ai-assistant.
// Add global test configuration / mocks here as the test suite grows.

// jsdom has no Worker, and importing the ui-components barrel builds one at module load (the serial
// monitor's match counter), so anything reaching it — the ui/ barrel does — fails before it runs.
class NoopWorker {
  postMessage = (): void => undefined;
  terminate = (): void => undefined;
  addEventListener = (): void => undefined;
  removeEventListener = (): void => undefined;
}

globalThis.Worker ??= NoopWorker as unknown as typeof Worker;

if (typeof globalThis.DOMRect !== 'function') {
  class DOMRect {
    constructor(
      public x = 0,
      public y = 0,
      public width = 0,
      public height = 0,
    ) {}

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

export {};
