export type ListFilterOption = { id: string; label: string };

export type ListFilterGroup = {
  id: string;
  label: string;
  options: ListFilterOption[];
};

// Group id -> checked option ids. A missing or empty group means no filter.
export type ListFilters = Record<string, string[]>;

export type ListSortOrder = 'asc' | 'desc';

export type ListSearchBarProps = {
  placeholder: string;
  // Called 300 ms after typing stops, and at once with '' on clear.
  onSearch: (query: string) => void;
  // Empty or missing: no filter button.
  filterGroups?: ListFilterGroup[];
  selectedFilters?: ListFilters;
  onFiltersChange?: (next: ListFilters) => void;
  showSort?: boolean;
  sortOrder?: ListSortOrder;
  onSortOrderChange?: (order: ListSortOrder) => void;
  className?: string;
};
