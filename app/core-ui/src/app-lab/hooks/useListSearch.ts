import {
  ListFilters,
  ListSearchBarProps,
  ListSortOrder,
} from '@cloud-editor-mono/ui-components/lib/components-by-app/app-lab';
import { useState } from 'react';

type UseListSearchOptions = Pick<
  ListSearchBarProps,
  'placeholder' | 'filterGroups' | 'showSort'
>;

interface UseListSearch {
  query: string;
  filters: ListFilters;
  sortOrder: ListSortOrder;
  searchBarProps: ListSearchBarProps;
}

export const useListSearch = ({
  placeholder,
  filterGroups,
  showSort,
}: UseListSearchOptions): UseListSearch => {
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState<ListFilters>({});
  const [sortOrder, setSortOrder] = useState<ListSortOrder>('asc');

  return {
    query,
    filters,
    sortOrder,
    searchBarProps: {
      placeholder,
      onSearch: setQuery,
      filterGroups,
      selectedFilters: filters,
      onFiltersChange: setFilters,
      showSort,
      sortOrder,
      onSortOrderChange: setSortOrder,
    },
  };
};
