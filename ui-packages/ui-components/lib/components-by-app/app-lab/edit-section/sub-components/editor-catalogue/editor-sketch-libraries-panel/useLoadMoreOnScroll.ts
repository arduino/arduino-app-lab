import { useEffect, useState } from 'react';

// Distance from the end of the list at which the next page is requested, so
// the rows usually arrive before the user reaches the end.
const PRELOAD_MARGIN = '200px';

const findScrollParent = (element: HTMLElement): HTMLElement | null => {
  let parent = element.parentElement;
  while (parent) {
    const { overflowY } = getComputedStyle(parent);
    if (overflowY === 'auto' || overflowY === 'scroll') {
      return parent;
    }
    parent = parent.parentElement;
  }
  return null;
};

// Calls `onLoadMore` when the element given to the returned ref comes within
// PRELOAD_MARGIN of the visible part of its scroll container.
export const useLoadMoreOnScroll = <T extends HTMLElement>({
  enabled,
  onLoadMore,
}: {
  enabled: boolean;
  onLoadMore?: () => void;
}): ((element: T | null) => void) => {
  const [marker, setMarker] = useState<T | null>(null);

  // A new observer reports the marker's current position. Creating one after
  // each page therefore loads the next page too when the list still does not
  // fill the container; the old observer would see no change and stay silent.
  useEffect(() => {
    if (!enabled || !marker || !onLoadMore) {
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          onLoadMore();
        }
      },
      { root: findScrollParent(marker), rootMargin: PRELOAD_MARGIN },
    );
    observer.observe(marker);
    return () => observer.disconnect();
  }, [enabled, marker, onLoadMore]);

  return setMarker;
};
