import { ReactNode } from 'react';

export type SearchInFilesOptionId = 'matchCase' | 'wholeWord' | 'regex';

export type SearchInFilesToggles = Record<SearchInFilesOptionId, boolean>;

// One occurrence. Columns are 0-based UTF-16 units in the full line, `end` exclusive.
export type SearchInFilesMatch = {
  id: string;
  // App-relative path of the file the occurrence is in.
  path: string;
  line: number;
  start: number;
  end: number;
  preview: string;
  // Column of the line where `preview` begins.
  previewStart: number;
  // The text that replaces the occurrence, set while Replace has text.
  replacement?: string;
};

export type SearchInFilesRow = {
  id: string;
  kind: 'file' | 'brick-page';
  // A file's name, or the brick's name for a brick page.
  name: string;
  // The brick page's name; file rows show the file name only.
  detail?: string;
  // Picks the brick pictogram, as in the Explorer.
  brickCategory?: string;
  // Picks the file icon.
  fileName: string;
  matches: SearchInFilesMatch[];
};

export type SearchInFilesSectionId = 'files' | 'bricks';

export type SearchInFilesSection = {
  id: SearchInFilesSectionId;
  rows: SearchInFilesRow[];
};

export type SearchInFilesSummary = {
  results: number;
  files: number;
  truncated: boolean;
};

export type SearchInFilesLogic = () => {
  query: string;
  setQuery: (query: string) => void;
  // Enter: search now, without the typing pause.
  runSearch: () => void;
  // Esc: clears the query and the results.
  clearSearch: () => void;
  options: SearchInFilesToggles;
  toggleOption: (option: SearchInFilesOptionId) => void;

  replaceOpen: boolean;
  toggleReplace: () => void;
  replaceText: string;
  setReplaceText: (text: string) => void;
  canReplace: boolean;
  replaceAll: () => void;

  filtersOpen: boolean;
  toggleFilters: () => void;
  include: string;
  setInclude: (patterns: string) => void;
  exclude: string;
  setExclude: (patterns: string) => void;

  isSearching: boolean;
  // True while Replace all writes the files.
  isReplacing?: boolean;
  error?: string;
  // Undefined before the first search of a query.
  summary?: SearchInFilesSummary;
  sections: SearchInFilesSection[];
  // Changes with every new search, so row state (collapsed rows) resets.
  resultsId: number;
  selectedMatchId?: string;
  openMatch: (row: SearchInFilesRow, match: SearchInFilesMatch) => void;
  dismissRow: (row: SearchInFilesRow) => void;
  dismissMatch: (match: SearchInFilesMatch) => void;

  renderFileIcon: (fileName: string) => ReactNode;
};
