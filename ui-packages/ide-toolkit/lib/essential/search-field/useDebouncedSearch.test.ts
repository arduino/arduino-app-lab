import { act, renderHook } from '@testing-library/react';
import { StrictMode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import useDebouncedSearch from './useDebouncedSearch';

const filterByPrefix = (items: string[], query: string): string[] =>
  items.filter((item) => item.startsWith(query));

describe('useDebouncedSearch', () => {
  // Cloud Editor's Examples section passes `examples ?? []` while the query
  // loads, so the hook receives a new array on every render. Under StrictMode
  // on React 19, copying that array into state from an effect never settled.
  it('settles when the caller passes a new array on every render, under StrictMode', () => {
    let renders = 0;

    const { result } = renderHook(
      () => {
        renders += 1;
        // Stops a render loop with a clear failure instead of a hung worker.
        if (renders > 50) throw new Error('useDebouncedSearch did not settle');
        const loadedItems: string[] | undefined = undefined;
        return useDebouncedSearch<string>(loadedItems ?? [], filterByPrefix);
      },
      { wrapper: StrictMode },
    );

    expect(result.current.filteredItems).toEqual([]);
    expect(renders).toBeLessThan(10);
  });

  describe('with fake timers', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('returns the items unfiltered until the debounced query is set', () => {
      const items = ['Blink', 'Fade', 'Button'];
      const { result } = renderHook(() =>
        useDebouncedSearch(items, filterByPrefix),
      );

      expect(result.current.filteredItems).toBe(items);

      act(() => {
        result.current.setQuery('B');
      });
      expect(result.current.filteredItems).toBe(items);

      act(() => {
        vi.advanceTimersByTime(300);
      });
      expect(result.current.debouncedQuery).toBe('B');
      expect(result.current.filteredItems).toEqual(['Blink', 'Button']);
    });

    it('follows new items while a query is active', () => {
      const { result, rerender } = renderHook(
        ({ items }: { items: string[] }) =>
          useDebouncedSearch(items, filterByPrefix),
        { initialProps: { items: ['Blink'] } },
      );

      act(() => {
        result.current.setQuery('F');
      });
      act(() => {
        vi.advanceTimersByTime(300);
      });
      expect(result.current.filteredItems).toEqual([]);

      rerender({ items: ['Blink', 'Fade'] });
      expect(result.current.filteredItems).toEqual(['Fade']);
    });

    it('keeps the last list while the items are undefined', () => {
      const { result, rerender } = renderHook(
        ({ items }: { items?: string[] }) =>
          useDebouncedSearch(items, filterByPrefix),
        { initialProps: { items: ['Blink', 'Fade'] as string[] | undefined } },
      );

      act(() => {
        result.current.setQuery('F');
      });
      act(() => {
        vi.advanceTimersByTime(300);
      });
      expect(result.current.filteredItems).toEqual(['Fade']);

      rerender({ items: undefined });
      expect(result.current.filteredItems).toEqual(['Fade']);

      rerender({ items: ['Fern'] });
      expect(result.current.filteredItems).toEqual(['Fern']);
    });
  });

  it('returns an empty list when no items are given', () => {
    const { result } = renderHook(() => useDebouncedSearch());

    expect(result.current.filteredItems).toEqual([]);
  });
});
