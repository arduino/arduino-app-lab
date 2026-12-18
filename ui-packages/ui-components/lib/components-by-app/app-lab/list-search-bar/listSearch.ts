import { ListFilters, ListSortOrder } from './listSearchBar.type';

type ApplyListSearchOptions<T> = {
  query: string;
  filters?: ListFilters;
  getText: (item: T) => (string | undefined)[];
  matchFilter?: (item: T, groupId: string, optionId: string) => boolean;
};

// Inside a group any checked option matches; every group with checked
// options must match.
export const applyListSearch = <T>(
  items: T[],
  { query, filters = {}, getText, matchFilter }: ApplyListSearchOptions<T>,
): T[] => {
  const needle = query.trim().toLowerCase();
  const activeGroups = Object.entries(filters).filter(
    ([, optionIds]) => optionIds.length > 0,
  );

  return items.filter((item) => {
    if (
      needle &&
      !getText(item).some((text) => text?.toLowerCase().includes(needle))
    ) {
      return false;
    }

    if (!matchFilter) {
      return true;
    }

    return activeGroups.every(([groupId, optionIds]) =>
      optionIds.some((optionId) => matchFilter(item, groupId, optionId)),
    );
  });
};

export const countListFilters = (filters: ListFilters = {}): number =>
  Object.values(filters).reduce((total, ids) => total + ids.length, 0);

export const sortByName = <T extends { name?: string }>(
  items: T[],
  order: ListSortOrder,
): T[] => {
  const sorted = [...items].sort((a, b) =>
    (a.name ?? '').localeCompare(b.name ?? '', undefined, {
      sensitivity: 'base',
    }),
  );
  if (order === 'desc') {
    sorted.reverse();
  }
  return sorted;
};
