/**
 * The installed-libraries list follows `hasSketch`, and a failed or silent
 * library search ends as an error. The daemon calls are stubbed.
 */

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { createElement, ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  LIBRARY_SEARCH_TIMEOUT_MS,
  useSketchLibraries,
} from './useSketchLibraries';

const h = vi.hoisted(() => ({
  addAppSketchLibrary: vi.fn(),
  deleteAppSketchLibrary: vi.fn(),
  getAppSketchLibraries: vi.fn(),
  getSketchLibraries: vi.fn(),
}));

vi.mock(
  '@cloud-editor-mono/domain/src/services/services-by-app/app-lab',
  () => ({
    getAppSketchLibraries: h.getAppSketchLibraries,
    getSketchLibraries: h.getSketchLibraries,
    addAppSketchLibrary: h.addAppSketchLibrary,
    deleteAppSketchLibrary: h.deleteAppSketchLibrary,
  }),
);

const APP_ID = 'app-1';

type Props = {
  hasSketch: boolean | undefined;
  onAddSuccess?: Parameters<typeof useSketchLibraries>[0]['onAddSuccess'];
  onDeleteSuccess?: Parameters<typeof useSketchLibraries>[0]['onDeleteSuccess'];
};

const renderLibraries = (
  initial: Props,
): ReturnType<
  typeof renderHook<ReturnType<typeof useSketchLibraries>, Props>
> => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return renderHook(
    ({ hasSketch, onAddSuccess, onDeleteSuccess }: Props) =>
      useSketchLibraries({
        appId: APP_ID,
        hasSketch,
        onAddSuccess,
        onDeleteSuccess,
      }),
    {
      initialProps: initial,
      wrapper: ({ children }: { children: ReactNode }) =>
        createElement(QueryClientProvider, { client }, children),
    },
  );
};

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('useSketchLibraries', () => {
  it('sends no libraries request without a sketch', async () => {
    const { result } = renderLibraries({ hasSketch: false });

    await Promise.resolve();
    expect(h.getAppSketchLibraries).not.toHaveBeenCalled();
    expect(result.current.appLibraries).toBeUndefined();
  });

  it('drops the installed list when the sketch goes away', async () => {
    h.getAppSketchLibraries.mockResolvedValue({ libraries: ['Servo@1.3.0'] });
    const { result, rerender } = renderLibraries({ hasSketch: true });
    await waitFor(() =>
      expect(result.current.appLibraries).toEqual([
        { id: 'Servo', version: '1.3.0' },
      ]),
    );

    rerender({ hasSketch: false });

    expect(result.current.appLibraries).toBeUndefined();
    expect(result.current.appLibrariesById).toEqual({});
    expect(h.getAppSketchLibraries).toHaveBeenCalledTimes(1);
  });

  it('does not show the old list while a re-added sketch loads its own', async () => {
    h.getAppSketchLibraries.mockResolvedValueOnce({
      libraries: ['Servo@1.3.0'],
    });
    const { result, rerender } = renderLibraries({ hasSketch: true });
    await waitFor(() => expect(result.current.appLibraries).toHaveLength(1));

    rerender({ hasSketch: false });

    let resolveSecond: (value: { libraries: string[] }) => void = () =>
      undefined;
    h.getAppSketchLibraries.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveSecond = resolve;
      }),
    );
    rerender({ hasSketch: true });
    await waitFor(() =>
      expect(h.getAppSketchLibraries).toHaveBeenCalledTimes(2),
    );
    expect(result.current.appLibraries).toBeUndefined();

    resolveSecond({ libraries: [] });
    await waitFor(() => expect(result.current.appLibraries).toEqual([]));
  });

  it('keeps the installed list while the sketch folder listing is unknown', async () => {
    h.getAppSketchLibraries.mockResolvedValue({ libraries: ['Servo@1.3.0'] });
    const { result, rerender } = renderLibraries({ hasSketch: true });
    await waitFor(() => expect(result.current.appLibraries).toHaveLength(1));

    rerender({ hasSketch: undefined });

    expect(result.current.appLibraries).toEqual([
      { id: 'Servo', version: '1.3.0' },
    ]);
    expect(result.current.appLibrariesById).toEqual({ Servo: '1.3.0' });
  });

  describe('library search', () => {
    const LIBRARY = { id: 'Servo', name: 'Servo' };

    it('loads the next page while keeping the search and previous results', async () => {
      h.getSketchLibraries.mockImplementation(({ query }) =>
        Promise.resolve({
          libraries: [
            { id: `library-${query.page}`, name: `Library ${query.page}` },
          ],
          pagination: { page: query.page, total_pages: 2 },
        }),
      );
      const { result } = renderLibraries({ hasSketch: true });
      act(() =>
        result.current.searchSketchLibraries({
          search: 'servo',
          architecture: 'zephyr',
        }),
      );
      await waitFor(() => expect(result.current.libraries).toHaveLength(1));
      expect(result.current.hasMoreLibraries).toBe(true);

      act(() => result.current.fetchMoreLibraries());

      await waitFor(() => expect(result.current.libraries).toHaveLength(2));
      expect(result.current.hasMoreLibraries).toBe(false);
      expect(h.getSketchLibraries).toHaveBeenLastCalledWith({
        query: expect.objectContaining({
          search: 'servo',
          architecture: 'zephyr',
          page: 2,
        }),
      });
    });

    it('sends one catalogue request per page, with no core library request', async () => {
      h.getSketchLibraries.mockResolvedValue({
        libraries: [LIBRARY],
        pagination: { page: 1, total_pages: 145 },
      });
      const { result } = renderLibraries({ hasSketch: true });

      act(() => result.current.searchSketchLibraries({ search: 'router' }));

      await waitFor(() => expect(result.current.libraries).toEqual([LIBRARY]));
      expect(h.getSketchLibraries).toHaveBeenCalledTimes(1);
      expect(h.getSketchLibraries).toHaveBeenCalledWith({
        query: { search: 'router', page: 1, limit: 50 },
      });
    });

    it('stops loading pages after a failed page until the search is retried', async () => {
      let failNextPage = true;
      h.getSketchLibraries.mockImplementation(({ query }) => {
        if (query.page === 2 && failNextPage) {
          return Promise.reject(new Error('no internet'));
        }
        return Promise.resolve({
          libraries: [{ id: `library-${query.page}`, name: 'Library' }],
          pagination: { page: query.page, total_pages: 3 },
        });
      });
      const catalogueCalls = (): number =>
        h.getSketchLibraries.mock.calls.length;
      const { result } = renderLibraries({ hasSketch: true });
      act(() => result.current.searchSketchLibraries({}));
      await waitFor(() => expect(result.current.libraries).toHaveLength(1));

      act(() => result.current.fetchMoreLibraries());
      await waitFor(() => expect(result.current.librarySearchError).toBe(true));
      expect(result.current.hasMoreLibraries).toBe(false);
      expect(result.current.libraries).toHaveLength(1);

      const callsAfterFailure = catalogueCalls();
      act(() => result.current.fetchMoreLibraries());
      expect(catalogueCalls()).toBe(callsAfterFailure);

      failNextPage = false;
      act(() => result.current.retryLibrarySearch());
      await waitFor(() =>
        expect(result.current.librarySearchError).toBe(false),
      );
      expect(result.current.hasMoreLibraries).toBe(true);
    });

    it('reports an error when the search request fails', async () => {
      h.getSketchLibraries.mockRejectedValue(new Error('no internet'));
      const { result } = renderLibraries({ hasSketch: true });

      act(() => result.current.searchSketchLibraries({}));

      await waitFor(() => expect(result.current.librarySearchError).toBe(true));
      expect(result.current.librarySearchIsLoading).toBe(false);
    });

    it('reports an error when the search gets no reply in time', async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      h.getSketchLibraries.mockReturnValue(new Promise(() => undefined));
      const { result } = renderLibraries({ hasSketch: true });

      act(() => result.current.searchSketchLibraries({}));
      await waitFor(() =>
        expect(result.current.librarySearchIsLoading).toBe(true),
      );

      await act(async () => {
        await vi.advanceTimersByTimeAsync(LIBRARY_SEARCH_TIMEOUT_MS);
      });

      await waitFor(() => expect(result.current.librarySearchError).toBe(true));
      expect(result.current.librarySearchIsLoading).toBe(false);
    });

    it('counts every failed search, including a retry that fails at once', async () => {
      h.getSketchLibraries.mockRejectedValue(new Error('no internet'));
      const { result } = renderLibraries({ hasSketch: true });
      act(() => result.current.searchSketchLibraries({}));
      await waitFor(() => expect(result.current.librarySearchError).toBe(true));
      const firstCount = result.current.librarySearchErrorCount;

      act(() => result.current.retryLibrarySearch());

      await waitFor(() =>
        expect(result.current.librarySearchErrorCount).toBeGreaterThan(
          firstCount,
        ),
      );
      expect(result.current.librarySearchError).toBe(true);
    });

    it('shows loading again on retry and clears the error on success', async () => {
      let catalogue: () => Promise<unknown> = () =>
        Promise.reject(new Error('no internet'));
      h.getSketchLibraries.mockImplementation(({ query }) =>
        query.platform ? Promise.resolve({ libraries: [] }) : catalogue(),
      );
      const { result } = renderLibraries({ hasSketch: true });
      act(() => result.current.searchSketchLibraries({}));
      await waitFor(() => expect(result.current.librarySearchError).toBe(true));

      let resolveRetry: (value: unknown) => void = () => undefined;
      catalogue = (): Promise<unknown> =>
        new Promise((resolve) => {
          resolveRetry = resolve;
        });
      act(() => result.current.retryLibrarySearch());
      await waitFor(() =>
        expect(result.current.librarySearchIsLoading).toBe(true),
      );

      resolveRetry({ libraries: [LIBRARY] });
      await waitFor(() => expect(result.current.libraries).toEqual([LIBRARY]));
      expect(result.current.librarySearchError).toBe(false);
      expect(result.current.librarySearchIsLoading).toBe(false);
    });
  });
});

it('waits for installed libraries before allowing catalogue actions', async () => {
  let resolveInstalled: (value: { libraries: string[] }) => void = () =>
    undefined;
  h.getAppSketchLibraries.mockReturnValue(
    new Promise<{ libraries: string[] }>((resolve) => {
      resolveInstalled = resolve;
    }),
  );
  h.getSketchLibraries.mockResolvedValue({
    libraries: [{ id: 'Servo', name: 'Servo' }],
    pagination: { page: 1, total_pages: 1 },
  });
  const { result } = renderLibraries({ hasSketch: true });
  act(() =>
    result.current.searchSketchLibraries({
      search: '',
      architecture: 'zephyr',
    }),
  );
  await waitFor(() => expect(result.current.libraries).toHaveLength(1));
  expect(result.current.librarySearchIsLoading).toBe(true);
  await act(async () => resolveInstalled({ libraries: ['Servo@1.3.0'] }));
  await waitFor(() =>
    expect(result.current.librarySearchIsLoading).toBe(false),
  );
  expect(result.current.appLibrariesById).toEqual({ Servo: '1.3.0' });
});

describe('add success', () => {
  it('reports the catalogue name and the version the app now has', async () => {
    h.getAppSketchLibraries
      .mockResolvedValueOnce({ libraries: [] })
      .mockResolvedValue({ libraries: ['Graphics@1.1.3'] });
    h.getSketchLibraries.mockResolvedValue({
      libraries: [{ id: 'Graphics', name: 'ArduinoGraphics' }],
      pagination: { page: 1, total_pages: 1 },
    });
    h.addAppSketchLibrary.mockResolvedValue(undefined);
    const onAddSuccess = vi.fn();
    const { result } = renderLibraries({ hasSketch: true, onAddSuccess });
    act(() =>
      result.current.searchSketchLibraries({
        search: '',
        architecture: 'zephyr',
      }),
    );
    await waitFor(() => expect(result.current.libraries).toHaveLength(1));

    act(() => result.current.addSketchLibrary('Graphics'));

    await waitFor(() =>
      expect(onAddSuccess).toHaveBeenCalledWith({
        name: 'ArduinoGraphics',
        version: '1.1.3',
        previousVersion: undefined,
      }),
    );
    expect(h.addAppSketchLibrary).toHaveBeenCalledWith(APP_ID, 'Graphics');
  });

  it('reports the previous version when an installed library is switched', async () => {
    h.getAppSketchLibraries
      .mockResolvedValueOnce({ libraries: ['Servo@1.3.0'] })
      .mockResolvedValue({ libraries: ['Servo@1.2.0'] });
    h.addAppSketchLibrary.mockResolvedValue(undefined);
    const onAddSuccess = vi.fn();
    const { result } = renderLibraries({ hasSketch: true, onAddSuccess });
    await waitFor(() =>
      expect(result.current.appLibrariesById).toEqual({ Servo: '1.3.0' }),
    );

    act(() => result.current.addSketchLibrary('Servo', '1.2.0'));

    await waitFor(() =>
      expect(onAddSuccess).toHaveBeenCalledWith({
        name: 'Servo',
        version: '1.2.0',
        previousVersion: '1.3.0',
      }),
    );
    expect(h.addAppSketchLibrary).toHaveBeenCalledWith(APP_ID, 'Servo@1.2.0');
  });

  it('deletes the installed version of a library', async () => {
    h.getAppSketchLibraries.mockResolvedValue({ libraries: ['Servo@1.3.0'] });
    h.deleteAppSketchLibrary.mockResolvedValue(undefined);
    const onDeleteSuccess = vi.fn();
    const { result } = renderLibraries({ hasSketch: true, onDeleteSuccess });

    let removed: boolean | undefined;
    await act(async () => {
      removed = await result.current.deleteSketchLibrary('Servo', '1.3.0');
    });

    expect(removed).toBe(true);
    expect(h.deleteAppSketchLibrary).toHaveBeenCalledWith(
      APP_ID,
      'Servo@1.3.0',
    );
    expect(onDeleteSuccess).toHaveBeenCalledWith({
      name: 'Servo',
      version: '1.3.0',
    });
  });

  it('returns false when the library is not deleted', async () => {
    h.getAppSketchLibraries.mockResolvedValue({ libraries: ['Servo@1.3.0'] });
    h.deleteAppSketchLibrary.mockRejectedValue(new Error('500'));
    const onDeleteSuccess = vi.fn();
    const { result } = renderLibraries({ hasSketch: true, onDeleteSuccess });

    let removed: boolean | undefined;
    await act(async () => {
      removed = await result.current.deleteSketchLibrary('Servo', '1.3.0');
    });

    expect(removed).toBe(false);
    expect(onDeleteSuccess).not.toHaveBeenCalled();
  });
});
