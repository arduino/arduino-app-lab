import { Meta } from '@storybook/react-vite';
import { ReactElement, useState } from 'react';

import { applyListSearch, sortByName } from './listSearch';
import { ListSearchBar } from './ListSearchBar';
import {
  ListFilterGroup,
  ListFilters,
  ListSortOrder,
} from './listSearchBar.type';
import { ListSearchEmpty } from './ListSearchEmpty';

export default {
  title: 'App Lab/ListSearchBar',
  component: ListSearchBar,
} as Meta<typeof ListSearchBar>;

type Item = { name: string; description: string; author: string };

const items: Item[] = [
  { name: 'Camera', description: 'Capture frames', author: 'Arduino' },
  { name: 'Weather', description: 'Read a forecast', author: 'Arduino' },
  { name: 'Air quality', description: 'Read sensor data', author: 'App' },
  { name: 'Mood detector', description: 'Detect a face mood', author: 'App' },
];

const sourceGroup: ListFilterGroup = {
  id: 'source',
  label: 'Source',
  options: [
    { id: 'arduino', label: 'Arduino' },
    { id: 'community', label: 'Community' },
  ],
};

const Example = ({ withFilter }: { withFilter: boolean }): ReactElement => {
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState<ListFilters>({});
  const [sortOrder, setSortOrder] = useState<ListSortOrder>('asc');

  const visible = sortByName(
    applyListSearch(items, {
      query,
      filters,
      getText: (item) => [item.name, item.description, item.author],
      matchFilter: (item, _groupId, optionId) =>
        optionId === 'arduino'
          ? item.author === 'Arduino'
          : item.author !== 'Arduino',
    }),
    sortOrder,
  );

  const filterGroups = withFilter ? [sourceGroup] : undefined;

  return (
    <div style={{ width: '320px', padding: '16px' }}>
      <ListSearchBar
        placeholder="Search"
        onSearch={setQuery}
        filterGroups={filterGroups}
        selectedFilters={filters}
        onFiltersChange={setFilters}
        sortOrder={sortOrder}
        onSortOrderChange={setSortOrder}
      />
      {visible.length === 0 ? (
        <ListSearchEmpty items="Bricks" query={query} />
      ) : (
        <ul style={{ color: 'var(--text-default)', fontSize: '12px' }}>
          {visible.map((item) => (
            <li key={item.name}>{item.name}</li>
          ))}
        </ul>
      )}
    </div>
  );
};

export const SearchFilterSort = {
  render: (): ReactElement => <Example withFilter />,
};

export const SearchSort = {
  render: (): ReactElement => <Example withFilter={false} />,
};

export const SearchOnly = {
  render: (): ReactElement => (
    <div style={{ width: '320px', padding: '16px' }}>
      <ListSearchBar
        placeholder="Search"
        onSearch={(): void => undefined}
        showSort={false}
      />
    </div>
  ),
};

export const NoMatch = {
  render: (): ReactElement => (
    <div style={{ width: '320px' }}>
      <ListSearchEmpty items="Bricks" query="zigbee" />
    </div>
  ),
};
