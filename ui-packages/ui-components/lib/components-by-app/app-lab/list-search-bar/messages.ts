import { defineMessages } from 'react-intl';

export const messages = defineMessages({
  filter: {
    id: 'listSearchBar.filter',
    defaultMessage: 'Filter',
    description: 'Label of the button that opens the list filters',
  },
  sort: {
    id: 'listSearchBar.sort',
    defaultMessage: 'Sort: {order, select, desc {Z–A} other {A–Z}}',
    description:
      'Label of the button that switches the list sort order. order is the current order: asc or desc',
  },
  activeFilters: {
    id: 'listSearchBar.activeFilters',
    defaultMessage:
      '{count, plural, one {# filter active} other {# filters active}}',
    description: 'Screen reader text for the count badge on the filter button',
  },
  noMatch: {
    id: 'listSearchBar.noMatch',
    defaultMessage: 'No {items} match "{query}".',
    description:
      'Shown when a list search gives no result. items is the plural noun of the list, query is the typed text',
  },
  noFilterMatch: {
    id: 'listSearchBar.noFilterMatch',
    defaultMessage: 'No {items} match the filters.',
    description:
      'Shown when the active filters give no result and no search text is typed. items is the plural noun of the list',
  },
  noMatchHint: {
    id: 'listSearchBar.noMatchHint',
    defaultMessage: 'Check the spelling or try another word.',
    description: 'Hint below the no-match message of a list search',
  },
});
