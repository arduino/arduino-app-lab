import { useMemo, useRef, useState } from 'react';
import { useDebounce } from 'react-use';

interface UseDebouncedSearchResult<T> {
  filteredItems: T[];
  query: string;
  setQuery: (query: string) => void;
  debouncedQuery: string;
}

const DEFAULT_DEBOUNCE_MS = 300;

const noItems: never[] = [];

const useDebouncedSearch = <T = unknown>(
  initialItems?: T[],
  filterItemsFn?: (items: T[], query: string) => T[],
  debounceDelay = DEFAULT_DEBOUNCE_MS,
): UseDebouncedSearchResult<T> => {
  const [debouncedQuery, setDebouncedQuery] = useState<string>('');
  const [query, setQuery] = useState<string>('');

  useDebounce(() => setDebouncedQuery(query), debounceDelay, [
    query,
    debounceDelay,
  ]);

  // While a caller refetches, its items can go `undefined`; the last list stays
  // on screen until new items arrive, instead of flashing the empty state.
  const lastItemsRef = useRef(initialItems);
  if (initialItems) lastItemsRef.current = initialItems;
  const items = initialItems ?? lastItemsRef.current;

  // Derived during render, never copied into state from an effect: callers pass
  // arrays built during their own render (`items ?? []`), and an effect that
  // stores a new array on every render re-renders forever.
  const filteredItems = useMemo(() => {
    if (!items) return noItems;
    if (!debouncedQuery || !filterItemsFn) return items;
    return filterItemsFn(items, debouncedQuery);
  }, [debouncedQuery, filterItemsFn, items]);

  return { filteredItems, query, setQuery, debouncedQuery };
};

export default useDebouncedSearch;
