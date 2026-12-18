import { defineMessages } from 'react-intl';

export const messages = defineMessages({
  searchPlaceholder: {
    id: 'search-in-files.search-placeholder',
    defaultMessage: 'Search in files',
    description: 'Placeholder of the Search in files field',
  },
  searchLabel: {
    id: 'search-in-files.search-label',
    defaultMessage: 'Search in files',
    description: 'Accessible label of the Search in files field',
  },
  replacePlaceholder: {
    id: 'search-in-files.replace-placeholder',
    defaultMessage: 'Replace',
    description: 'Placeholder of the Replace field in Search in files',
  },
  toggleReplace: {
    id: 'search-in-files.toggle-replace',
    defaultMessage: 'Toggle Replace',
    description: 'Tooltip of the chevron that shows or hides the Replace field',
  },
  replaceAll: {
    id: 'search-in-files.replace-all',
    defaultMessage: 'Replace all',
    description: 'Button that replaces every listed match',
  },
  moreOptions: {
    id: 'search-in-files.more-options',
    defaultMessage: 'More options',
    description: 'Button that shows or hides the include and exclude fields',
  },
  matchCase: {
    id: 'search-in-files.match-case',
    defaultMessage: 'Match case',
    description: 'Search option toggle',
  },
  matchWholeWord: {
    id: 'search-in-files.match-whole-word',
    defaultMessage: 'Match whole word',
    description: 'Search option toggle',
  },
  useRegex: {
    id: 'search-in-files.use-regex',
    defaultMessage: 'Use regular expression',
    description: 'Search option toggle',
  },
  filesToInclude: {
    id: 'search-in-files.files-to-include',
    defaultMessage: 'Files to include',
    description: 'Label of the include patterns field',
  },
  filesToExclude: {
    id: 'search-in-files.files-to-exclude',
    defaultMessage: 'Files to exclude',
    description: 'Label of the exclude patterns field',
  },
  includePlaceholder: {
    id: 'search-in-files.include-placeholder',
    defaultMessage: 'e.g. *.ino, sketch',
    description: 'Placeholder of the include patterns field',
  },
  excludePlaceholder: {
    id: 'search-in-files.exclude-placeholder',
    defaultMessage: 'e.g. README.md, bricks',
    description: 'Placeholder of the exclude patterns field',
  },
  summary: {
    id: 'search-in-files.summary',
    defaultMessage:
      '{results, plural, one {# result} other {# results}} in {files, plural, one {# file} other {# files}}',
    description: 'Result count above the Search in files results',
  },
  noResults: {
    id: 'search-in-files.no-results',
    defaultMessage: 'No results',
    description: 'Shown when a search finds nothing',
  },
  truncated: {
    id: 'search-in-files.truncated',
    defaultMessage: 'Only the first results are shown. Refine the search.',
    description: 'Shown when the search stopped at its result limit',
  },
  filesSection: {
    id: 'search-in-files.files-section',
    defaultMessage: 'Files',
    description: 'Header of the file results section',
  },
  bricksSection: {
    id: 'search-in-files.bricks-section',
    defaultMessage: 'Bricks',
    description: 'Header of the custom Brick results section',
  },
  dismiss: {
    id: 'search-in-files.dismiss',
    defaultMessage: 'Dismiss',
    description: 'Hides a result row from the list; files do not change',
  },
  toggleRow: {
    id: 'search-in-files.toggle-row',
    defaultMessage: 'Expand or collapse',
    description: 'Accessible label of the chevron of a result file',
  },
});
