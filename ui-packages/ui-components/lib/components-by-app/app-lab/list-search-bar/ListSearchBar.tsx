import clsx from 'clsx';
import { ReactElement, useRef, useState } from 'react';
import { useDebounce } from 'react-use';

import { InputStyle } from '../../../essential/input/input.type';
import SearchField from '../../../essential/search-field/SearchField';
import styles from './list-search-bar.module.scss';
import { ListSearchBarProps } from './listSearchBar.type';
import { FilterButton } from './sub-components/filter-button/FilterButton';
import { SortButton } from './sub-components/sort-button/SortButton';

export const LIST_SEARCH_DEBOUNCE_MS = 300;

export const ListSearchBar = ({
  placeholder,
  onSearch,
  filterGroups,
  selectedFilters = {},
  onFiltersChange,
  showSort = true,
  sortOrder = 'asc',
  onSortOrderChange,
  className,
}: ListSearchBarProps): ReactElement => {
  const [value, setValue] = useState('');
  const lastSearched = useRef('');

  const search = (query: string): void => {
    if (query === lastSearched.current) {
      return;
    }
    lastSearched.current = query;
    onSearch(query);
  };

  useDebounce(() => search(value), LIST_SEARCH_DEBOUNCE_MS, [value]);

  return (
    <div className={clsx(styles['row'], className)}>
      <SearchField
        aria-label={placeholder}
        placeholder={placeholder}
        value={value}
        onChange={setValue}
        onClear={(): void => search('')}
        inputStyle={InputStyle.AppLab}
        classes={{ container: styles['search'] }}
      />
      {filterGroups && filterGroups.length > 0 && (
        <FilterButton
          groups={filterGroups}
          selected={selectedFilters}
          onChange={onFiltersChange}
        />
      )}
      {showSort && (
        <SortButton order={sortOrder} onChange={onSortOrderChange} />
      )}
    </div>
  );
};
