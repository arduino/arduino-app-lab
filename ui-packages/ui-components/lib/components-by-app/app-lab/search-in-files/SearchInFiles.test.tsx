// An IntlProvider is wrapped so plural messages ("N results in M files") are formatted.
import { fireEvent, render, screen, within } from '@testing-library/react';
import { IntlProvider } from 'react-intl';
import { describe, expect, it, vi } from 'vitest';

import { SearchInFiles } from './SearchInFiles';
import {
  SearchInFilesLogic,
  SearchInFilesMatch,
  SearchInFilesRow,
} from './searchInFiles.type';

const match = (
  id: string,
  line: number,
  preview: string,
  start: number,
  end: number,
  replacement?: string,
): SearchInFilesMatch => ({
  id,
  path: 'python/main.py',
  line,
  start,
  end,
  preview,
  previewStart: 0,
  replacement,
});

const FILE_ROW: SearchInFilesRow = {
  id: 'python/main.py',
  kind: 'file',
  name: 'main.py',
  detail: 'python',
  fileName: 'main.py',
  matches: [match('m1', 3, 'led.on()', 0, 3), match('m2', 7, 'x = led', 4, 7)],
};

const BRICK_ROW: SearchInFilesRow = {
  id: 'brick:overview:my_brick',
  kind: 'brick-page',
  name: 'My brick',
  detail: 'Overview',
  fileName: 'bricks/my_brick/README.md',
  matches: [
    {
      ...match('m3', 1, '# led', 2, 5),
      path: 'bricks/my_brick/README.md',
    },
  ],
};

type Logic = ReturnType<SearchInFilesLogic>;

const makeLogic = (overrides: Partial<Logic> = {}): Logic => ({
  query: 'led',
  setQuery: vi.fn(),
  runSearch: vi.fn(),
  clearSearch: vi.fn(),
  options: { matchCase: false, wholeWord: true, regex: false },
  toggleOption: vi.fn(),
  replaceOpen: false,
  toggleReplace: vi.fn(),
  replaceText: '',
  setReplaceText: vi.fn(),
  canReplace: true,
  replaceAll: vi.fn(),
  filtersOpen: false,
  toggleFilters: vi.fn(),
  include: '',
  setInclude: vi.fn(),
  exclude: '',
  setExclude: vi.fn(),
  isSearching: false,
  summary: { results: 3, files: 2, truncated: false },
  sections: [
    { id: 'files', rows: [FILE_ROW] },
    { id: 'bricks', rows: [BRICK_ROW] },
  ],
  resultsId: 1,
  openMatch: vi.fn(),
  dismissRow: vi.fn(),
  dismissMatch: vi.fn(),
  renderFileIcon: () => null,
  ...overrides,
});

const renderView = (
  overrides: Partial<Logic> = {},
  focusRequest?: number,
): {
  logic: Logic;
  rerender: (next: Partial<Logic>, request?: number) => void;
} => {
  const logic = makeLogic(overrides);
  const view = (current: Logic, request?: number) => (
    <IntlProvider locale="en">
      <SearchInFiles logic={() => current} focusRequest={request} />
    </IntlProvider>
  );
  const { rerender } = render(view(logic, focusRequest));
  return {
    logic,
    rerender: (next, request = focusRequest) =>
      rerender(view({ ...logic, ...next }, request)),
  };
};

const field = (): HTMLElement =>
  screen.getByRole('textbox', { name: 'Search in files' });

const fileRow = (name: string): HTMLElement =>
  screen
    .getAllByRole('treeitem')
    .find(
      (row) =>
        row.hasAttribute('aria-expanded') && row.textContent?.includes(name),
    ) as HTMLElement;

const matchRows = (): HTMLElement[] =>
  screen
    .getAllByRole('treeitem')
    .filter((row) => !row.hasAttribute('aria-expanded'));

describe('SearchInFiles', () => {
  it('focuses the empty field when it opens, and again on each request', () => {
    const { rerender } = renderView({ query: '' }, 1);
    expect(field()).toHaveFocus();

    field().blur();
    rerender({}, 1);
    expect(field()).not.toHaveFocus();

    rerender({}, 2);
    expect(field()).toHaveFocus();
  });

  it('runs the search on Enter and clears it on Esc', () => {
    const { logic } = renderView();

    fireEvent.keyDown(field(), { key: 'Enter' });
    expect(logic.runSearch).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(field(), { key: 'Escape' });
    expect(logic.clearSearch).toHaveBeenCalledTimes(1);
  });

  it('shows the progress bar while searching or replacing, and hides it when idle', () => {
    const bar = (): Element | null =>
      document.querySelector('[class*=progress-bar]');
    const { rerender } = renderView();
    expect(bar()).toBeNull();

    rerender({ isReplacing: true });
    expect(bar()).not.toBeNull();

    rerender({ isReplacing: false, isSearching: true });
    expect(bar()).not.toBeNull();

    rerender({ isSearching: false });
    expect(bar()).toBeNull();
  });

  it('has no clear button in the field', () => {
    renderView();

    expect(screen.queryByRole('button', { name: /clear/i })).toBeNull();
  });

  it('shows each option as a toggle with its state', () => {
    const { logic } = renderView();

    expect(
      screen.getByRole('button', { name: 'Match whole word' }),
    ).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Match case' }));

    expect(logic.toggleOption).toHaveBeenCalledWith('matchCase');
  });

  it('shows the summary the logic counts', () => {
    renderView();

    expect(screen.getByRole('status')).toHaveTextContent(
      '3 results in 2 files',
    );
  });

  it('says No results for a search that found nothing', () => {
    renderView({
      summary: { results: 0, files: 0, truncated: false },
      sections: [],
    });

    expect(screen.getByRole('status')).toHaveTextContent('No results');
  });

  it('lists a Brick page with the Brick name and the page', () => {
    renderView();

    const bricks = screen.getByRole('tree', { name: 'Bricks' });
    expect(within(bricks).getByText('My brick')).toBeInTheDocument();
    expect(within(bricks).getByText('Overview')).toBeInTheDocument();
  });

  it('shows the match counter only while a row is collapsed', () => {
    renderView();
    const row = fileRow('main.py');
    expect(within(row).queryByText('2')).toBeNull();

    fireEvent.click(row);

    expect(row).toHaveAttribute('aria-expanded', 'false');
    expect(within(row).getByText('2')).toBeInTheDocument();
    expect(matchRows().map((r) => r.textContent)).toEqual(['1: # led']);
  });

  it('expands every row again for a new search', () => {
    const { rerender } = renderView();
    fireEvent.click(fileRow('main.py'));

    rerender({ resultsId: 2 });

    expect(fileRow('main.py')).toHaveAttribute('aria-expanded', 'true');
  });

  it('dismisses a row or a match from their Dismiss button', () => {
    const { logic } = renderView();
    const row = fileRow('main.py');

    fireEvent.click(within(row).getByRole('button', { name: 'Dismiss' }));
    expect(logic.dismissRow).toHaveBeenCalledWith(FILE_ROW);
    // Dismiss does not toggle the row it sits on.
    expect(row).toHaveAttribute('aria-expanded', 'true');

    fireEvent.click(
      within(matchRows()[0]).getByRole('button', { name: 'Dismiss' }),
    );
    expect(logic.dismissMatch).toHaveBeenCalledWith(FILE_ROW.matches[0]);
  });

  it('opens a match on click and marks the selected one', () => {
    const { logic } = renderView({ selectedMatchId: 'm2' });

    fireEvent.click(matchRows()[0]);

    expect(logic.openMatch).toHaveBeenCalledWith(FILE_ROW, FILE_ROW.matches[0]);
    expect(screen.getByRole('treeitem', { selected: true })).toHaveTextContent(
      '7: x = led',
    );
  });

  it('previews a replacement: removed text struck through, new text after it', () => {
    renderView({
      replaceOpen: true,
      replaceText: 'LED',
      sections: [
        {
          id: 'files',
          rows: [
            {
              ...FILE_ROW,
              matches: [match('m1', 3, 'led.on()', 0, 3, 'LED')],
            },
          ],
        },
      ],
    });

    const removed = screen.getByText('led');
    const added = screen.getByText('LED');
    expect(removed.className).toMatch(/match-removed/);
    expect(added.className).toMatch(/match-added/);
    expect(removed.nextSibling).toBe(added);
  });

  it('shows the Replace field and Replace all only while Replace is open', () => {
    const { logic, rerender } = renderView();
    expect(screen.queryByRole('button', { name: 'Replace all' })).toBeNull();

    rerender({ replaceOpen: true });
    fireEvent.click(screen.getByRole('button', { name: 'Replace all' }));

    expect(logic.replaceAll).toHaveBeenCalledTimes(1);
    expect(
      screen.getByRole('textbox', { name: 'Replace' }),
    ).toBeInTheDocument();
  });

  it('shows the include and exclude fields only while More options is on', () => {
    const { logic, rerender } = renderView();
    expect(
      screen.queryByRole('textbox', { name: 'Files to include' }),
    ).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'More options' }));
    expect(logic.toggleFilters).toHaveBeenCalledTimes(1);

    rerender({ filtersOpen: true });
    fireEvent.change(
      screen.getByRole('textbox', { name: 'Files to exclude' }),
      {
        target: { value: 'README.md' },
      },
    );
    expect(logic.setExclude).toHaveBeenCalledWith('README.md');
  });

  it('focuses the Replace field when Replace opens, and Files to include when More options opens', () => {
    const { rerender } = renderView();
    expect(
      screen.getByRole('textbox', { name: 'Search in files' }),
    ).toHaveFocus();

    rerender({ replaceOpen: true });
    expect(screen.getByRole('textbox', { name: 'Replace' })).toHaveFocus();

    rerender({ replaceOpen: true, filtersOpen: true });
    expect(
      screen.getByRole('textbox', { name: 'Files to include' }),
    ).toHaveFocus();
  });

  it('keeps the focus on the search field when the view appears with Replace already open', () => {
    renderView({ replaceOpen: true, filtersOpen: true });

    expect(
      screen.getByRole('textbox', { name: 'Search in files' }),
    ).toHaveFocus();
  });

  it('shows a search error under the field', () => {
    renderView({ error: 'Invalid regular expression: Unterminated group' });

    expect(screen.getByRole('alert')).toHaveTextContent('Unterminated group');
    expect(field()).toHaveAttribute('aria-invalid', 'true');
  });
});
