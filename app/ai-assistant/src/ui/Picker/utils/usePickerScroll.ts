import { useLayoutEffect } from 'react';

// A long list opens on the selected option, just below its group label; a list of search results starts at the top.
export const usePickerScroll = (
  list: HTMLElement | null,
  query: string | undefined,
  groupLabelClass: string,
): void => {
  useLayoutEffect(() => {
    if (!list) {
      return;
    }

    if (query) {
      list.scrollTop = 0;
      return;
    }

    const selected = list.querySelector<HTMLElement>(
      'li[role="option"][aria-selected="true"]',
    );

    if (
      !selected ||
      selected.offsetTop + selected.offsetHeight <= list.clientHeight
    ) {
      return;
    }

    const label = list.querySelector<HTMLElement>(`.${groupLabelClass}`);
    list.scrollTop = selected.offsetTop - (label?.offsetHeight ?? 0);
  }, [list, query, groupLabelClass]);
};
