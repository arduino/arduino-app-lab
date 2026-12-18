import '@testing-library/jest-dom/vitest';

// Testing Library detects fake timers by reading a global `jest`, which vitest does not
// define. Without this shim its `waitFor` and its async `act` wrapper schedule a timer
// that the fake clock never runs, and every test that combines `vi.useFakeTimers()` with
// an async Testing Library call hangs until the test timeout.
(
  globalThis as typeof globalThis & {
    jest?: { advanceTimersByTime: (ms: number) => void };
  }
).jest = {
  advanceTimersByTime: vi.advanceTimersByTime.bind(vi),
};
