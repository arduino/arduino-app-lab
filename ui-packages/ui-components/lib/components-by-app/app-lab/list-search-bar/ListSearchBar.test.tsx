import {
  act,
  render as rtlRender,
  RenderOptions,
  RenderResult,
  screen,
  waitFor,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ComponentProps, ReactElement } from 'react';
import { IntlProvider } from 'react-intl';
import { describe, expect, it, vi } from 'vitest';

import { LIST_SEARCH_DEBOUNCE_MS, ListSearchBar } from './ListSearchBar';
import { ListFilterGroup } from './listSearchBar.type';
import { ListSearchEmpty } from './ListSearchEmpty';

const render = (ui: ReactElement, options?: RenderOptions): RenderResult =>
  rtlRender(ui, {
    wrapper: ({ children }) => (
      <IntlProvider locale="en">{children}</IntlProvider>
    ),
    ...options,
  });

vi.mock('@cloud-editor-mono/images/assets/icons', async (importOriginal) => {
  const actual = await importOriginal<
    typeof import('@cloud-editor-mono/images/assets/icons')
  >();
  return {
    ...actual,
    OperationSortAsc: (): ReactElement => <svg data-testid="sort-asc" />,
    OperationSortDesc: (): ReactElement => <svg data-testid="sort-desc" />,
  };
});

const sourceGroup: ListFilterGroup = {
  id: 'source',
  label: 'Source',
  options: [
    { id: 'arduino', label: 'Arduino' },
    { id: 'community', label: 'Community' },
  ],
};

const renderBar = (
  props: Partial<ComponentProps<typeof ListSearchBar>> = {},
): { onSearch: ReturnType<typeof vi.fn> } => {
  const onSearch = vi.fn();
  render(<ListSearchBar placeholder="Search" onSearch={onSearch} {...props} />);
  return { onSearch };
};

const filterButton = (): HTMLElement =>
  screen.getByRole('button', { name: 'Filter', hidden: true });

const sortButton = (): HTMLElement =>
  screen.getByRole('button', { name: /^Sort/, hidden: true });

describe('ListSearchBar', () => {
  it('calls onSearch once, after typing stops', async () => {
    const { onSearch } = renderBar();

    await userEvent.type(screen.getByRole('searchbox'), 'cam');

    expect(onSearch).not.toHaveBeenCalled();
    await waitFor(() => expect(onSearch).toHaveBeenCalledWith('cam'), {
      timeout: LIST_SEARCH_DEBOUNCE_MS * 3,
    });
    expect(onSearch).toHaveBeenCalledTimes(1);
  });

  it('does not call onSearch on mount', async () => {
    const { onSearch } = renderBar();

    await act(
      () =>
        new Promise((resolve) =>
          setTimeout(resolve, LIST_SEARCH_DEBOUNCE_MS * 2),
        ),
    );

    expect(onSearch).not.toHaveBeenCalled();
  });

  it('clears the text and calls onSearch with an empty query on X', async () => {
    const { onSearch } = renderBar();
    const input = screen.getByRole('searchbox');
    await userEvent.type(input, 'cam');
    await waitFor(() => expect(onSearch).toHaveBeenCalledWith('cam'), {
      timeout: LIST_SEARCH_DEBOUNCE_MS * 3,
    });

    await userEvent.click(
      screen.getByRole('button', { name: 'Clear search', hidden: true }),
    );

    expect(input).toHaveValue('');
    expect(onSearch).toHaveBeenLastCalledWith('');
  });

  it('shows no filter button without filter groups', () => {
    renderBar();
    expect(
      screen.queryByRole('button', { name: 'Filter', hidden: true }),
    ).toBeNull();
    expect(sortButton()).toBeInTheDocument();
  });

  it('shows no sort button when showSort is false', () => {
    renderBar({ showSort: false });
    expect(
      screen.queryByRole('button', { name: /^Sort/, hidden: true }),
    ).toBeNull();
  });

  it('calls onFiltersChange when an option is checked and unchecked', async () => {
    const onFiltersChange = vi.fn();
    const { rerender } = render(
      <ListSearchBar
        placeholder="Search"
        onSearch={vi.fn()}
        filterGroups={[sourceGroup]}
        selectedFilters={{}}
        onFiltersChange={onFiltersChange}
      />,
    );

    await userEvent.click(filterButton());
    expect(screen.getByRole('group', { name: 'Source' })).toBeVisible();
    await userEvent.click(screen.getByRole('checkbox', { name: 'Community' }));
    expect(onFiltersChange).toHaveBeenLastCalledWith({
      source: ['community'],
    });

    rerender(
      <ListSearchBar
        placeholder="Search"
        onSearch={vi.fn()}
        filterGroups={[sourceGroup]}
        selectedFilters={{ source: ['community'] }}
        onFiltersChange={onFiltersChange}
      />,
    );
    expect(screen.getByRole('checkbox', { name: 'Community' })).toBeChecked();
    await userEvent.click(screen.getByRole('checkbox', { name: 'Community' }));
    expect(onFiltersChange).toHaveBeenLastCalledWith({});
  });

  it('shows the count of checked options on the filter button', () => {
    render(
      <ListSearchBar
        placeholder="Search"
        onSearch={vi.fn()}
        filterGroups={[sourceGroup]}
        selectedFilters={{ source: ['arduino', 'community'], status: ['x'] }}
      />,
    );

    expect(screen.getByText('3')).toHaveAttribute('aria-hidden', 'true');
    expect(filterButton()).toHaveAccessibleDescription('3 filters active');
  });

  it('hides the count when no option is checked', () => {
    renderBar({ filterGroups: [sourceGroup], selectedFilters: { source: [] } });
    expect(screen.queryByText('0')).toBeNull();
    expect(filterButton()).not.toHaveAccessibleDescription(/active/);
  });

  it('shows the arrow-up icon for A–Z and the arrow-down icon for Z–A', () => {
    const { rerender } = render(
      <ListSearchBar placeholder="Search" onSearch={vi.fn()} sortOrder="asc" />,
    );
    expect(screen.getByTestId('sort-asc')).toBeInTheDocument();
    expect(screen.queryByTestId('sort-desc')).toBeNull();

    rerender(
      <ListSearchBar
        placeholder="Search"
        onSearch={vi.fn()}
        sortOrder="desc"
      />,
    );
    expect(screen.getByTestId('sort-desc')).toBeInTheDocument();
    expect(screen.queryByTestId('sort-asc')).toBeNull();
  });

  it('switches A–Z to Z–A on press, with no menu', async () => {
    const onSortOrderChange = vi.fn();
    renderBar({ sortOrder: 'asc', onSortOrderChange });

    expect(sortButton()).toHaveAccessibleName('Sort: A–Z');
    await userEvent.click(sortButton());

    expect(onSortOrderChange).toHaveBeenCalledWith('desc');
    expect(screen.queryByRole('menu', { hidden: true })).toBeNull();
  });

  it('switches Z–A to A–Z on press', async () => {
    const onSortOrderChange = vi.fn();
    renderBar({ sortOrder: 'desc', onSortOrderChange });

    expect(sortButton()).toHaveAccessibleName('Sort: Z–A');
    await userEvent.click(sortButton());

    expect(onSortOrderChange).toHaveBeenCalledWith('asc');
  });
});

describe('ListSearchEmpty', () => {
  it('names the list and the query', () => {
    render(<ListSearchEmpty items="Bricks" query="zigbee" />);
    expect(screen.getByRole('status')).toHaveTextContent(
      'No Bricks match "zigbee".Check the spelling or try another word.',
    );
  });

  it.each(['', '   '])(
    'names the filters and shows no hint when the query is %j',
    (query) => {
      render(<ListSearchEmpty items="Bricks" query={query} />);
      expect(screen.getByRole('status')).toHaveTextContent(
        /^No Bricks match the filters\.$/,
      );
    },
  );
});
