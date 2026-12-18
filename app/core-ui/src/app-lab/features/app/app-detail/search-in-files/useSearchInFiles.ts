import {
  AppFileReplace,
  AppSearchOptions,
  AppSearchResult,
  cancelSearch,
  getCodeSubjects,
  isUnsavedFile,
  onWatcherRefresh,
  reloadCodeSubject,
  replaceInApp,
  saveAppFile,
  SEARCH_CANCELLED_ERROR,
  searchInApp,
} from '@cloud-editor-mono/domain/src/services/services-by-app/app-lab';
import { FileIcon } from '@cloud-editor-mono/images/assets/file-icons';
import type { AppBrickListItem } from '@cloud-editor-mono/infrastructure';
import {
  getPanelEditorView,
  SearchInFilesLogic,
  SearchInFilesMatch,
  SearchInFilesOptionId,
  SearchInFilesRow,
  SearchInFilesToggles,
  useI18n,
} from '@cloud-editor-mono/ui-components/lib/components-by-app/app-lab';
import type { EditorView } from '@codemirror/view';
import {
  createElement,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import { sendAppLabNotification } from '../../../notifications';
import { isAbsoluteId, isHostLocalId } from '../hooks/filePaths';
import { messages } from './messages';
import {
  brickPageOfRow,
  BrickPageTab,
  buildReplaceEdits,
  buildSections,
  compileSearch,
  countRows,
  customBricksOf,
  splitPatterns,
} from './searchInFilesModel';
import { HighlightRange, showSearchResult } from './searchResultHighlight';

// The default 4 s is too short to read the message and reach Undo.
const UNDO_SNACKBAR_DURATION_MS = 10000;

export const SEARCH_DEBOUNCE_MS = 300;
// A burst of watcher events (a save, an agent edit) re-runs the search once.
const REFRESH_DEBOUNCE_MS = 500;
const VIEW_POLL_MS = 50;
const VIEW_POLL_ATTEMPTS = 100;

const errorText = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

const isCancelled = (error: unknown): boolean =>
  errorText(error) === SEARCH_CANCELLED_ERROR;

const normalizeNewlines = (text: string): string =>
  text.replace(/\r\n?/g, '\n');

// Resolves once a panel shows `path`: its document equals the file's buffer.
const waitForFileView = (path: string): Promise<EditorView | null> =>
  new Promise((resolve) => {
    let attempts = 0;
    const check = (): void => {
      attempts++;
      const buffer = getCodeSubjects().get(path)?.getValue().value;
      const view = (['A', 'B'] as const)
        .map(getPanelEditorView)
        .find(
          (candidate) =>
            !!candidate &&
            candidate.dom.isConnected &&
            buffer !== undefined &&
            candidate.state.doc.toString() === normalizeNewlines(buffer),
        );
      if (view) {
        resolve(view);
      } else if (attempts >= VIEW_POLL_ATTEMPTS) {
        resolve(null);
      } else {
        setTimeout(check, VIEW_POLL_MS);
      }
    };
    check();
  });

const toRange = (
  view: EditorView,
  match: SearchInFilesMatch,
): HighlightRange | undefined => {
  const { doc } = view.state;
  if (match.line > doc.lines) return undefined;
  const line = doc.line(match.line);
  const from = line.from + match.start;
  const to = line.from + match.end;
  return to <= line.to ? { from, to } : undefined;
};

// Files the editor holds with unsaved changes, by absolute path.
const unsavedBuffers = (appPath: string): Record<string, string> => {
  const buffers: Record<string, string> = {};
  getCodeSubjects().forEach((subject, id) => {
    if (isAbsoluteId(id) || isHostLocalId(id) || !isUnsavedFile(id)) return;
    buffers[`${appPath}/${id}`] = subject.getValue().value;
  });
  return buffers;
};

type UndoEntry =
  | { kind: 'buffer'; path: string; previous: string }
  | { kind: 'disk'; path: string; previous: string };

export type UseSearchInFilesParams = {
  appPath?: string;
  appBricks?: AppBrickListItem[];
  readOnly: boolean;
  // App-relative ids of the files open in either editor panel.
  openTabIds: string[];
  openFile: (path: string) => void;
  openBrickTab: (brickId: string, tab: BrickPageTab) => void;
  // Writes an open file's buffer, which the editor then saves as after typing. False: the file has no buffer.
  setFileBufferValue?: (path: string, value: string) => boolean;
  reloadLspFile?: (path: string) => void;
  // A replace or its undo changed files of these custom Bricks: their pages read them through other queries.
  onBrickFilesChanged?: (brickIds: string[]) => void;
};

// The custom Bricks whose folder holds any of `paths`.
const brickIdsOf = (paths: string[]): string[] => [
  ...new Set(
    paths
      .map((path) => /^bricks\/([^/]+)\//.exec(path)?.[1])
      .filter((id): id is string => !!id),
  ),
];

export type UseSearchInFiles = {
  searchInFilesLogic: SearchInFilesLogic;
};

// What a search ran with; results whose key differs from the inputs are stale.
const searchKeyOf = (
  query: string,
  options: SearchInFilesToggles,
  include: string[],
  exclude: string[],
): string => JSON.stringify([query, options, include, exclude]);

const DEFAULT_TOGGLES: SearchInFilesToggles = {
  matchCase: false,
  wholeWord: false,
  regex: false,
};

export function useSearchInFiles({
  appPath,
  appBricks,
  readOnly,
  openTabIds,
  openFile,
  openBrickTab,
  setFileBufferValue,
  reloadLspFile,
  onBrickFilesChanged,
}: UseSearchInFilesParams): UseSearchInFiles {
  const { formatMessage } = useI18n();

  const [query, setQueryState] = useState('');
  const [options, setOptions] = useState(DEFAULT_TOGGLES);
  const [replaceOpen, setReplaceOpen] = useState(false);
  const [replaceText, setReplaceText] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [include, setIncludeState] = useState('');
  const [exclude, setExcludeState] = useState('');
  const [result, setResult] = useState<AppSearchResult>();
  const [resultKey, setResultKey] = useState<string>();
  const [isSearching, setIsSearching] = useState(false);
  const [isReplacing, setIsReplacing] = useState(false);
  // State updates too late to stop a second click before the re-render.
  const replacingRef = useRef(false);
  const [error, setError] = useState<string>();
  const [dismissed, setDismissed] = useState<Set<string>>(() => new Set());
  const [resultsId, setResultsId] = useState(0);
  const [selectedMatchId, setSelectedMatchId] = useState<string>();

  // Read by the search when it runs, so a debounced call uses what the user typed last.
  const inputsRef = useRef({
    query,
    options,
    include,
    exclude,
    filtersOpen,
    appPath,
  });
  inputsRef.current = {
    query,
    options,
    include,
    exclude,
    filtersOpen,
    appPath,
  };
  const searchSeq = useRef(0);
  const debounceTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const clearResults = useCallback(() => {
    searchSeq.current++;
    setResult(undefined);
    setIsSearching(false);
    setError(undefined);
    setDismissed(new Set());
    setSelectedMatchId(undefined);
    setResultsId((id) => id + 1);
  }, []);

  const runSearch = useCallback(async (): Promise<void> => {
    clearTimeout(debounceTimer.current);
    const { query, options, include, exclude, filtersOpen, appPath } =
      inputsRef.current;
    if (!appPath || !query) {
      clearResults();
      void cancelSearch().catch(() => undefined);
      return;
    }
    const seq = ++searchSeq.current;
    try {
      // Shows an invalid pattern before the backend is asked.
      compileSearch(query, options);
    } catch (e) {
      void cancelSearch().catch(() => undefined);
      setIsSearching(false);
      setResult(undefined);
      setError(
        formatMessage(messages.invalidPattern, {
          // The engine's text repeats the pattern ("Invalid regular expression: /a(/gi: …"); the field shows it already.
          reason: errorText(e).replace(
            /^Invalid regular expression: (\/.*\/[a-z]*: )?/,
            '',
          ),
        }),
      );
      return;
    }
    const searchOptions: AppSearchOptions = {
      ...options,
      // Hidden fields do not filter: closing More options brings the full results back.
      include: filtersOpen ? splitPatterns(include) : [],
      exclude: filtersOpen ? splitPatterns(exclude) : [],
      buffers: unsavedBuffers(appPath),
    };
    setIsSearching(true);
    setError(undefined);
    try {
      const found = await searchInApp(appPath, query, searchOptions);
      if (seq !== searchSeq.current) return;
      setResult(found);
      setResultKey(
        searchKeyOf(
          query,
          options,
          searchOptions.include,
          searchOptions.exclude,
        ),
      );
      setDismissed(new Set());
      setSelectedMatchId(undefined);
      setResultsId((id) => id + 1);
      setIsSearching(false);
    } catch (e) {
      // A newer search, or the cancel of a cleared one, stopped this one: the newer state stands.
      if (isCancelled(e) || seq !== searchSeq.current) return;
      setIsSearching(false);
      setResult(undefined);
      const reason = errorText(e);
      setError(
        /invalid search pattern/i.test(reason)
          ? formatMessage(messages.invalidPattern, {
              reason: reason.replace(/^invalid search pattern: /i, ''),
            })
          : formatMessage(messages.searchFailed, { reason }),
      );
    }
  }, [clearResults, formatMessage]);

  const scheduleSearch = useCallback(
    (delay: number) => {
      clearTimeout(debounceTimer.current);
      debounceTimer.current = setTimeout(() => void runSearch(), delay);
    },
    [runSearch],
  );

  const setQuery = useCallback(
    (next: string) => {
      setQueryState(next);
      inputsRef.current.query = next;
      if (next) {
        scheduleSearch(SEARCH_DEBOUNCE_MS);
      } else {
        // Deleting the text clears the results at once.
        void runSearch();
      }
    },
    [runSearch, scheduleSearch],
  );

  const setInclude = useCallback(
    (next: string) => {
      setIncludeState(next);
      inputsRef.current.include = next;
      scheduleSearch(SEARCH_DEBOUNCE_MS);
    },
    [scheduleSearch],
  );

  const setExclude = useCallback(
    (next: string) => {
      setExcludeState(next);
      inputsRef.current.exclude = next;
      scheduleSearch(SEARCH_DEBOUNCE_MS);
    },
    [scheduleSearch],
  );

  const toggleOption = useCallback(
    (option: SearchInFilesOptionId) => {
      const prev = inputsRef.current.options;
      const next = { ...prev, [option]: !prev[option] };
      inputsRef.current.options = next;
      setOptions(next);
      void runSearch();
    },
    [runSearch],
  );

  const clearSearch = useCallback(() => {
    setQueryState('');
    inputsRef.current.query = '';
    void runSearch();
  }, [runSearch]);

  const runSearchNow = useCallback(() => void runSearch(), [runSearch]);

  // The app changed or this screen left: nothing of the old search may land.
  useEffect(() => {
    clearResults();
    setQueryState('');
    const timer = debounceTimer;
    const seq = searchSeq;
    return () => {
      clearTimeout(timer.current);
      seq.current++;
    };
  }, [appPath, clearResults]);

  // A change on disk in the app may change the results.
  const hasResults = !!result;
  useEffect(() => {
    if (!appPath || !hasResults) return undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const unsubscribe = onWatcherRefresh((event) => {
      if (event.path !== appPath && !event.path.startsWith(`${appPath}/`)) {
        return;
      }
      clearTimeout(timer);
      timer = setTimeout(() => void runSearch(), REFRESH_DEBOUNCE_MS);
    });
    return () => {
      clearTimeout(timer);
      unsubscribe();
    };
  }, [appPath, hasResults, runSearch]);

  const customBricks = useMemo(() => customBricksOf(appBricks), [appBricks]);
  const pageLabels = useMemo(
    () => ({
      overview: formatMessage(messages.overviewPage),
      examples: formatMessage(messages.examplesPage),
      documentation: formatMessage(messages.documentationPage),
    }),
    [formatMessage],
  );
  const pattern = useMemo(() => {
    try {
      return query ? compileSearch(query, options) : undefined;
    } catch {
      return undefined;
    }
  }, [query, options]);

  const showsPreview = replaceOpen && replaceText !== '';
  const sections = useMemo(
    () =>
      result && appPath
        ? buildSections({
            result,
            appPath,
            customBricks,
            dismissed,
            pattern,
            replaceText: showsPreview ? replaceText : undefined,
            isRegex: options.regex,
            pageLabels,
          })
        : [],
    [
      result,
      appPath,
      customBricks,
      dismissed,
      pattern,
      showsPreview,
      replaceText,
      options.regex,
      pageLabels,
    ],
  );
  const summary = useMemo(
    () => result && { ...countRows(sections), truncated: result.truncated },
    [result, sections],
  );

  const openMatch = useCallback(
    (row: SearchInFilesRow, match: SearchInFilesMatch) => {
      setSelectedMatchId(match.id);
      const page = brickPageOfRow(row);
      if (page) {
        openBrickTab(page.brickId, page.tab);
        return;
      }
      openFile(match.path);
      const others = row.matches.filter((other) => other.path === match.path);
      void waitForFileView(match.path).then((view) => {
        const main = view && toRange(view, match);
        if (!view || !main) return;
        showSearchResult(
          view,
          main,
          others
            .map((other) => toRange(view, other))
            .filter((range): range is HighlightRange => !!range),
        );
      });
    },
    [openBrickTab, openFile],
  );

  // The design asks for no Undo here: files do not change, and the next search lists the rows again.
  const dismissIds = useCallback((ids: string[]) => {
    setDismissed((prev) => new Set([...prev, ...ids]));
  }, []);

  const dismissRow = useCallback(
    (row: SearchInFilesRow) => dismissIds([row.id]),
    [dismissIds],
  );
  const dismissMatch = useCallback(
    (match: SearchInFilesMatch) => dismissIds([match.id]),
    [dismissIds],
  );

  const openTabIdsRef = useRef(openTabIds);
  openTabIdsRef.current = openTabIds;

  const undoReplace = useCallback(
    async (entries: UndoEntry[]) => {
      if (!appPath) return;
      let failed = 0;
      await Promise.all(
        entries.map(async (entry) => {
          if (entry.kind === 'buffer') {
            if (!setFileBufferValue?.(entry.path, entry.previous)) failed++;
            return;
          }
          try {
            await saveAppFile(`${appPath}/${entry.path}`, entry.previous);
            reloadCodeSubject(entry.path, entry.previous, 'refetch');
            reloadLspFile?.(entry.path);
          } catch (e) {
            console.error('[search-in-files] undo failed', entry.path, e);
            failed++;
          }
        }),
      );
      if (failed) {
        sendAppLabNotification({
          message: formatMessage(messages.undoFailed, { files: failed }),
          variant: 'error',
        });
      }
      const bricks = brickIdsOf(entries.map((entry) => entry.path));
      if (bricks.length) onBrickFilesChanged?.(bricks);
      void runSearch();
    },
    [
      appPath,
      setFileBufferValue,
      reloadLspFile,
      onBrickFilesChanged,
      formatMessage,
      runSearch,
    ],
  );

  // Typing a new query leaves the old results listed until the pause ends; they must not be replaced.
  const inputsKey = searchKeyOf(
    query,
    options,
    filtersOpen ? splitPatterns(include) : [],
    filtersOpen ? splitPatterns(exclude) : [],
  );
  const canReplace =
    !readOnly &&
    replaceOpen &&
    !isSearching &&
    !isReplacing &&
    resultKey === inputsKey &&
    (summary?.results ?? 0) > 0;

  const writeReplacements = useCallback(async () => {
    if (!appPath || !result || !canReplace) return;
    const replaceSections = buildSections({
      result,
      appPath,
      customBricks,
      dismissed,
      pattern,
      replaceText,
      isRegex: options.regex,
      pageLabels,
    });
    const edits = buildReplaceEdits(replaceSections, appPath);
    const undo: UndoEntry[] = [];
    let occurrences = 0;
    let skipped = 0;
    const openIds = new Set(openTabIdsRef.current);
    const relPathOf = (absPath: string): string =>
      absPath.slice(appPath.length + 1);
    const open: AppFileReplace[] = [];
    const onDisk: AppFileReplace[] = [];
    edits.forEach((edit) => {
      const path = relPathOf(edit.path);
      const content =
        openIds.has(path) && setFileBufferValue
          ? getCodeSubjects().get(path)?.getValue().value
          : undefined;
      if (content === undefined) onDisk.push(edit);
      else open.push({ ...edit, content });
    });

    // Open files first: the backend only computes their text, so their tabs change at once.
    try {
      if (open.length) {
        (await replaceInApp(open)).forEach((fileResult) => {
          const path = relPathOf(fileResult.path);
          if (
            fileResult.error ||
            !setFileBufferValue?.(path, fileResult.content)
          ) {
            skipped++;
            return;
          }
          undo.push({ kind: 'buffer', path, previous: fileResult.previous });
          occurrences += fileResult.replaced;
        });
      }
    } catch (e) {
      console.error('[search-in-files] replace failed', e);
      skipped += open.length;
    }

    if (onDisk.length) {
      try {
        (await replaceInApp(onDisk)).forEach((fileResult) => {
          if (fileResult.error) {
            skipped++;
            return;
          }
          const path = relPathOf(fileResult.path);
          // A buffer kept from an earlier open must not save the old text back.
          reloadCodeSubject(path, fileResult.content, 'refetch');
          reloadLspFile?.(path);
          undo.push({ kind: 'disk', path, previous: fileResult.previous });
          occurrences += fileResult.replaced;
        });
      } catch (e) {
        console.error('[search-in-files] replace failed', e);
        if (!undo.length) {
          sendAppLabNotification({
            message: formatMessage(messages.replaceFailed),
            variant: 'error',
          });
          return;
        }
        skipped += onDisk.length;
      }
    }

    if (undo.length) {
      sendAppLabNotification({
        message: formatMessage(messages.replaced, { occurrences }),
        variant: 'info',
        duration: UNDO_SNACKBAR_DURATION_MS,
        actions: [
          {
            text: formatMessage(messages.undo),
            onClick: ({ dismiss }): void => {
              dismiss();
              void undoReplace(undo);
            },
          },
        ],
      });
    }
    if (skipped) {
      sendAppLabNotification({
        message: formatMessage(messages.replaceSkipped, { files: skipped }),
        variant: 'warning',
      });
    }
    const bricks = brickIdsOf(undo.map((entry) => entry.path));
    if (bricks.length) onBrickFilesChanged?.(bricks);
    // As VS Code: the replaced matches leave and the list is empty; nothing searches again until the user does.
    if (undo.length) clearResults();
    else void runSearch();
  }, [
    appPath,
    result,
    canReplace,
    customBricks,
    dismissed,
    pattern,
    replaceText,
    options.regex,
    pageLabels,
    setFileBufferValue,
    reloadLspFile,
    onBrickFilesChanged,
    formatMessage,
    undoReplace,
    runSearch,
    clearResults,
  ]);

  const toggleReplace = useCallback(() => setReplaceOpen((open) => !open), []);
  const toggleFilters = useCallback(() => {
    const open = !inputsRef.current.filtersOpen;
    inputsRef.current.filtersOpen = open;
    setFiltersOpen(open);
    const { include, exclude } = inputsRef.current;
    if (splitPatterns(include).length || splitPatterns(exclude).length) {
      void runSearch();
    }
  }, [runSearch]);
  const renderFileIcon = useCallback(
    (fileName: string) => createElement(FileIcon, { fileName }),
    [],
  );
  const replaceAll = useCallback(async () => {
    if (replacingRef.current) return;
    replacingRef.current = true;
    setIsReplacing(true);
    try {
      await writeReplacements();
    } finally {
      replacingRef.current = false;
      setIsReplacing(false);
    }
  }, [writeReplacements]);
  const replaceAllNow = useCallback(() => void replaceAll(), [replaceAll]);

  const searchInFilesLogic: SearchInFilesLogic = useCallback(
    () => ({
      query,
      setQuery,
      runSearch: runSearchNow,
      clearSearch,
      options,
      toggleOption,
      replaceOpen,
      toggleReplace,
      replaceText,
      setReplaceText,
      canReplace,
      replaceAll: replaceAllNow,
      filtersOpen,
      toggleFilters,
      include,
      setInclude,
      exclude,
      setExclude,
      isSearching,
      isReplacing,
      error,
      summary,
      sections,
      resultsId,
      selectedMatchId,
      openMatch,
      dismissRow,
      dismissMatch,
      renderFileIcon,
    }),
    [
      query,
      setQuery,
      runSearchNow,
      clearSearch,
      options,
      toggleOption,
      replaceOpen,
      toggleReplace,
      replaceText,
      canReplace,
      replaceAllNow,
      filtersOpen,
      toggleFilters,
      include,
      setInclude,
      exclude,
      setExclude,
      isSearching,
      isReplacing,
      error,
      summary,
      sections,
      resultsId,
      selectedMatchId,
      openMatch,
      dismissRow,
      dismissMatch,
      renderFileIcon,
    ],
  );

  return { searchInFilesLogic };
}
