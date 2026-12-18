import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  SEARCH_DEBOUNCE_MS,
  useSearchInFiles,
  UseSearchInFilesParams,
} from './useSearchInFiles';

const APP = '/home/arduino/ArduinoApps/my-app';

const h = vi.hoisted(() => ({
  searchInApp: vi.fn(),
  cancelSearch: vi.fn(() => Promise.resolve()),
  replaceInApp: vi.fn(),
  saveAppFile: vi.fn(() => Promise.resolve()),
  reloadCodeSubject: vi.fn(),
  codeSubjects: new Map<string, { getValue: () => { value: string } }>(),
  unsaved: new Set<string>(),
  notify: vi.fn(),
}));

vi.mock(
  '@cloud-editor-mono/domain/src/services/services-by-app/app-lab',
  () => ({
    SEARCH_CANCELLED_ERROR: 'search-cancelled',
    searchInApp: h.searchInApp,
    cancelSearch: h.cancelSearch,
    replaceInApp: h.replaceInApp,
    saveAppFile: h.saveAppFile,
    reloadCodeSubject: h.reloadCodeSubject,
    getCodeSubjects: () => h.codeSubjects,
    isUnsavedFile: (id: string) => h.unsaved.has(id),
    onWatcherRefresh: () => () => undefined,
  }),
);
vi.mock(
  '@cloud-editor-mono/ui-components/lib/components-by-app/app-lab',
  () => ({
    getPanelEditorView: () => null,
    useI18n: () => ({
      formatMessage: (
        message: { id: string },
        values?: Record<string, unknown>,
      ): string => `${message.id}${values ? JSON.stringify(values) : ''}`,
    }),
  }),
);
vi.mock('@cloud-editor-mono/images/assets/file-icons', () => ({
  FileIcon: (): null => null,
}));
vi.mock('../../../notifications', () => ({
  sendAppLabNotification: h.notify,
}));

const match = (line: number, start: number, end: number, preview: string) => ({
  line,
  start,
  end,
  preview,
  previewStart: 0,
});

const resultOf = (files: Record<string, ReturnType<typeof match>[]>) => ({
  files: Object.entries(files).map(([rel, matches]) => ({
    path: `${APP}/${rel}`,
    matches,
  })),
  total: Object.values(files).flat().length,
  truncated: false,
});

const buffer = (value: string) => ({ getValue: () => ({ value }) });

const render = (params: Partial<UseSearchInFilesParams> = {}) =>
  renderHook(() =>
    useSearchInFiles({
      appPath: APP,
      appBricks: [],
      readOnly: false,
      openTabIds: [],
      openFile: vi.fn(),
      openBrickTab: vi.fn(),
      ...params,
    }),
  );

type Rendered = ReturnType<typeof render>;
const logic = (rendered: Rendered) =>
  rendered.result.current.searchInFilesLogic();

const flush = async (): Promise<void> => {
  await act(async () => {
    await Promise.resolve();
  });
};

const typeQuery = async (rendered: Rendered, query: string): Promise<void> => {
  act(() => logic(rendered).setQuery(query));
  await act(async () => {
    vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS);
  });
  await flush();
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.clearAllMocks();
  h.codeSubjects.clear();
  h.unsaved.clear();
  h.searchInApp.mockResolvedValue(resultOf({}));
});

afterEach(() => {
  vi.useRealTimers();
});

describe('useSearchInFiles searching', () => {
  it('searches after the typing pause, once, with what was typed last', async () => {
    const rendered = render();

    act(() => logic(rendered).setQuery('le'));
    act(() => vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS - 1));
    act(() => logic(rendered).setQuery('led'));
    act(() => vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS - 1));
    expect(h.searchInApp).not.toHaveBeenCalled();

    await act(async () => {
      vi.advanceTimersByTime(1);
    });

    expect(h.searchInApp).toHaveBeenCalledTimes(1);
    expect(h.searchInApp).toHaveBeenCalledWith(APP, 'led', {
      matchCase: false,
      wholeWord: false,
      regex: false,
      include: [],
      exclude: [],
      buffers: {},
    });
  });

  it('searches at once on Enter', async () => {
    const rendered = render();
    act(() => logic(rendered).setQuery('led'));

    await act(async () => logic(rendered).runSearch());

    expect(h.searchInApp).toHaveBeenCalledTimes(1);
  });

  it('runs again at once when an option is toggled', async () => {
    const rendered = render();
    await typeQuery(rendered, 'led');

    await act(async () => logic(rendered).toggleOption('wholeWord'));

    expect(h.searchInApp).toHaveBeenCalledTimes(2);
    expect(h.searchInApp.mock.calls[1][2]).toMatchObject({ wholeWord: true });
    expect(logic(rendered).options.wholeWord).toBe(true);
  });

  it('does not search an empty query', async () => {
    const rendered = render();

    await act(async () => logic(rendered).runSearch());
    act(() => logic(rendered).setQuery(''));
    act(() => vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS));

    expect(h.searchInApp).not.toHaveBeenCalled();
  });

  it('sends the include and exclude patterns split on commas while More options is open', async () => {
    const rendered = render();
    act(() => logic(rendered).toggleFilters());
    act(() => logic(rendered).setInclude(' *.ino, sketch ,'));
    act(() => logic(rendered).setExclude('README.md'));
    await typeQuery(rendered, 'led');

    expect(h.searchInApp).toHaveBeenLastCalledWith(
      APP,
      'led',
      expect.objectContaining({
        include: ['*.ino', 'sketch'],
        exclude: ['README.md'],
      }),
    );
  });

  it('stops applying the patterns when More options closes, and applies them again when it opens', async () => {
    const rendered = render();
    act(() => logic(rendered).toggleFilters());
    act(() => logic(rendered).setInclude('*.ino'));
    await typeQuery(rendered, 'led');
    h.searchInApp.mockClear();

    await act(async () => logic(rendered).toggleFilters());
    expect(h.searchInApp).toHaveBeenCalledTimes(1);
    expect(h.searchInApp.mock.calls[0][2]).toMatchObject({
      include: [],
      exclude: [],
    });
    // The typed pattern stays in its field.
    expect(logic(rendered).include).toBe('*.ino');

    await act(async () => logic(rendered).toggleFilters());
    expect(h.searchInApp.mock.calls[1][2]).toMatchObject({
      include: ['*.ino'],
    });
  });

  it('does not search again on More options when no pattern is typed', async () => {
    const rendered = render();
    await typeQuery(rendered, 'led');
    h.searchInApp.mockClear();

    await act(async () => logic(rendered).toggleFilters());

    expect(h.searchInApp).not.toHaveBeenCalled();
  });

  it('clears the query and the results on Esc', async () => {
    h.searchInApp.mockResolvedValue(
      resultOf({ 'a.py': [match(1, 0, 3, 'led')] }),
    );
    const rendered = render();
    await typeQuery(rendered, 'led');
    expect(logic(rendered).summary).toMatchObject({ results: 1, files: 1 });

    act(() => logic(rendered).clearSearch());
    await flush();

    expect(logic(rendered).query).toBe('');
    expect(logic(rendered).summary).toBeUndefined();
    expect(logic(rendered).sections).toEqual([]);
  });

  it('ignores a search that a newer one cancelled', async () => {
    let rejectFirst: (reason: unknown) => void = () => undefined;
    h.searchInApp
      .mockImplementationOnce(
        () => new Promise((_resolve, reject) => (rejectFirst = reject)),
      )
      .mockResolvedValueOnce(resultOf({ 'b.py': [match(1, 0, 3, 'led')] }));
    const rendered = render();
    act(() => logic(rendered).setQuery('le'));
    await act(async () => logic(rendered).runSearch());
    act(() => logic(rendered).setQuery('led'));
    await act(async () => logic(rendered).runSearch());

    await act(async () => rejectFirst('search-cancelled'));

    expect(logic(rendered).error).toBeUndefined();
    expect(logic(rendered).sections[0].rows[0].id).toBe('b.py');
    expect(logic(rendered).isSearching).toBe(false);
  });

  it('shows an invalid regular expression as the field error, without asking the board', async () => {
    const rendered = render();
    await act(async () => logic(rendered).toggleOption('regex'));
    await typeQuery(rendered, 'led(');

    expect(logic(rendered).error).toContain('search-in-files.invalid-pattern');
    expect(h.searchInApp).not.toHaveBeenCalled();
  });

  it('sends only the files with unsaved changes, by absolute path, for the backend to search', async () => {
    h.searchInApp.mockResolvedValue(
      resultOf({ 'a.py': [match(2, 4, 7, 'y = led')] }),
    );
    h.codeSubjects.set('a.py', buffer('x = 1\ny = led'));
    h.codeSubjects.set('saved.py', buffer('led'));
    h.unsaved.add('a.py');
    const rendered = render();

    await typeQuery(rendered, 'led');

    expect(h.searchInApp.mock.calls[0][2].buffers).toEqual({
      [`${APP}/a.py`]: 'x = 1\ny = led',
    });
    const [row] = logic(rendered).sections[0].rows;
    expect(row.matches.map((m) => [m.line, m.start])).toEqual([[2, 4]]);
  });
});

describe('useSearchInFiles dismiss', () => {
  it('hides a row and updates the summary, with no snackbar; the next search lists it again', async () => {
    h.searchInApp.mockResolvedValue(
      resultOf({
        'a.py': [match(1, 0, 3, 'led'), match(2, 0, 3, 'led')],
        'b.py': [match(1, 0, 3, 'led')],
      }),
    );
    const rendered = render();
    await typeQuery(rendered, 'led');

    act(() => logic(rendered).dismissRow(logic(rendered).sections[0].rows[0]));

    expect(logic(rendered).summary).toMatchObject({ results: 1, files: 1 });
    expect(h.notify).not.toHaveBeenCalled();

    await act(async () => logic(rendered).runSearch());

    expect(logic(rendered).summary).toMatchObject({ results: 3, files: 2 });
  });

  it('hides a single match', async () => {
    h.searchInApp.mockResolvedValue(
      resultOf({ 'a.py': [match(1, 0, 3, 'led'), match(2, 0, 3, 'led')] }),
    );
    const rendered = render();
    await typeQuery(rendered, 'led');

    act(() =>
      logic(rendered).dismissMatch(
        logic(rendered).sections[0].rows[0].matches[1],
      ),
    );

    expect(logic(rendered).summary).toMatchObject({ results: 1, files: 1 });
  });
});

describe('useSearchInFiles replace', () => {
  it.each([
    ['resolves', (resolve: (v: unknown) => void) => resolve([])],
    [
      'rejects',
      (_: unknown, reject: (e: Error) => void) =>
        reject(new Error('board gone')),
    ],
  ])(
    'is busy while Replace all writes, ignores a second press, and is free again when the write %s',
    async (_, settle) => {
      h.searchInApp.mockResolvedValue(
        resultOf({ 'a.py': [match(1, 0, 3, 'led')] }),
      );
      let finish: ((v: unknown) => void) | undefined;
      let fail: ((e: Error) => void) | undefined;
      h.replaceInApp.mockImplementation(
        () =>
          new Promise((resolve, reject) => {
            finish = resolve;
            fail = reject;
          }),
      );
      const rendered = render();
      await typeQuery(rendered, 'led');
      act(() => {
        logic(rendered).toggleReplace();
        logic(rendered).setReplaceText('LED');
      });
      expect(logic(rendered).canReplace).toBe(true);

      let first: Promise<void> | undefined;
      act(() => {
        first = logic(rendered).replaceAll() as Promise<void> | undefined;
        void logic(rendered).replaceAll();
      });

      expect(logic(rendered).isReplacing).toBe(true);
      expect(logic(rendered).canReplace).toBe(false);
      expect(h.replaceInApp).toHaveBeenCalledTimes(1);

      await act(async () => {
        settle(finish as (v: unknown) => void, fail as (e: Error) => void);
        await first;
      });
      await flush();

      expect(logic(rendered).isReplacing).toBe(false);
    },
  );

  it('previews the replacement on every match while Replace has text', async () => {
    h.searchInApp.mockResolvedValue(
      resultOf({ 'a.py': [match(1, 0, 3, 'led')] }),
    );
    const rendered = render();
    await typeQuery(rendered, 'led');

    act(() => logic(rendered).toggleReplace());
    expect(logic(rendered).sections[0].rows[0].matches[0].replacement).toBe(
      undefined,
    );

    act(() => logic(rendered).setReplaceText('LED'));
    expect(logic(rendered).sections[0].rows[0].matches[0].replacement).toBe(
      'LED',
    );
  });

  it('edits open files in their buffer and the others on the board, skips dismissed rows, empties the list, and Undo restores', async () => {
    h.searchInApp.mockResolvedValue(
      resultOf({
        'open.py': [match(1, 0, 3, 'led')],
        'closed.py': [match(2, 4, 7, 'x = led')],
        'dismissed.py': [match(1, 0, 3, 'led')],
      }),
    );
    h.codeSubjects.set('open.py', buffer('led = 1'));
    const replacedText: Record<string, [string, string]> = {
      [`${APP}/open.py`]: ['led = 1', 'LED = 1'],
      [`${APP}/closed.py`]: ['a\nx = led', 'a\nx = LED'],
    };
    h.replaceInApp.mockImplementation(
      async (edits: { path: string; replacements: unknown[] }[]) =>
        edits.map((edit) => ({
          path: edit.path,
          previous: replacedText[edit.path][0],
          content: replacedText[edit.path][1],
          replaced: edit.replacements.length,
        })),
    );
    const setFileBufferValue = vi.fn(() => true);
    const reloadLspFile = vi.fn();
    const rendered = render({
      openTabIds: ['open.py'],
      setFileBufferValue,
      reloadLspFile,
    });
    await typeQuery(rendered, 'led');
    act(() => {
      logic(rendered).toggleReplace();
      logic(rendered).setReplaceText('LED');
    });
    const dismissed = logic(rendered).sections[0].rows.find(
      (row) => row.id === 'dismissed.py',
    );
    act(() => dismissed && logic(rendered).dismissRow(dismissed));
    h.searchInApp.mockClear();

    await act(async () => logic(rendered).replaceAll());

    // Open files go first, alone, so their tabs change before the board writes.
    expect(h.replaceInApp).toHaveBeenNthCalledWith(1, [
      {
        path: `${APP}/open.py`,
        replacements: [
          { line: 1, start: 0, end: 3, expected: 'led', text: 'LED' },
        ],
        content: 'led = 1',
      },
    ]);
    expect(h.replaceInApp).toHaveBeenNthCalledWith(2, [
      {
        path: `${APP}/closed.py`,
        replacements: [
          { line: 2, start: 4, end: 7, expected: 'led', text: 'LED' },
        ],
      },
    ]);
    expect(setFileBufferValue).toHaveBeenCalledWith('open.py', 'LED = 1');
    expect(h.reloadCodeSubject).not.toHaveBeenCalledWith(
      'open.py',
      expect.anything(),
      expect.anything(),
    );
    expect(h.reloadCodeSubject).toHaveBeenCalledWith(
      'closed.py',
      'a\nx = LED',
      'refetch',
    );
    expect(reloadLspFile).toHaveBeenCalledWith('closed.py');
    // As VS Code: no new search, the list is empty, the texts stay.
    expect(h.searchInApp).not.toHaveBeenCalled();
    expect(logic(rendered).sections).toEqual([]);
    expect(logic(rendered).summary).toBeUndefined();
    expect(logic(rendered).query).toBe('led');
    expect(logic(rendered).replaceText).toBe('LED');

    const replaced = h.notify.mock.calls.find(([params]) =>
      String(params.message).startsWith('search-in-files.replaced'),
    );
    expect(replaced?.[0].message).toBe(
      'search-in-files.replaced{"occurrences":2}',
    );

    await act(async () =>
      replaced?.[0].actions[0].onClick({ dismiss: vi.fn() }),
    );

    expect(setFileBufferValue).toHaveBeenLastCalledWith('open.py', 'led = 1');
    expect(h.saveAppFile).toHaveBeenCalledWith(
      `${APP}/closed.py`,
      'a\nx = led',
    );
    // Undo searches again, so the restored matches are listed.
    expect(h.searchInApp).toHaveBeenCalledTimes(1);
  });

  it('searches again when Replace all replaced nothing', async () => {
    h.searchInApp.mockResolvedValue(
      resultOf({ 'a.py': [match(1, 0, 3, 'led')] }),
    );
    h.replaceInApp.mockResolvedValue([
      {
        path: `${APP}/a.py`,
        previous: '',
        content: '',
        replaced: 0,
        error: 'changed',
      },
    ]);
    const rendered = render();
    await typeQuery(rendered, 'led');
    act(() => {
      logic(rendered).toggleReplace();
      logic(rendered).setReplaceText('LED');
    });
    h.searchInApp.mockClear();

    await act(async () => logic(rendered).replaceAll());

    expect(h.searchInApp).toHaveBeenCalledTimes(1);
  });

  it('is not offered while a new query waits for the typing pause, so it never replaces the old results', async () => {
    h.searchInApp.mockResolvedValue(
      resultOf({ 'a.py': [match(1, 0, 3, 'led'), match(2, 0, 3, 'led')] }),
    );
    const rendered = render();
    await typeQuery(rendered, 'led');
    act(() => {
      logic(rendered).toggleReplace();
      logic(rendered).setReplaceText('LED');
    });
    expect(logic(rendered).canReplace).toBe(true);

    act(() => logic(rendered).setQuery('led('));

    // The old results are still listed, but Replace all must not act on them.
    expect(logic(rendered).summary).toMatchObject({ results: 2 });
    expect(logic(rendered).canReplace).toBe(false);
    await act(async () => logic(rendered).replaceAll());
    expect(h.replaceInApp).not.toHaveBeenCalled();

    h.searchInApp.mockResolvedValue(
      resultOf({ 'a.py': [match(2, 0, 4, 'led(')] }),
    );
    await act(async () => {
      vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS);
    });
    await flush();

    expect(logic(rendered).canReplace).toBe(true);
  });

  it('is not offered on a read-only app', async () => {
    h.searchInApp.mockResolvedValue(
      resultOf({ 'a.py': [match(1, 0, 3, 'led')] }),
    );
    const rendered = render({ readOnly: true });
    await typeQuery(rendered, 'led');
    act(() => logic(rendered).toggleReplace());

    expect(logic(rendered).canReplace).toBe(false);
  });
});
