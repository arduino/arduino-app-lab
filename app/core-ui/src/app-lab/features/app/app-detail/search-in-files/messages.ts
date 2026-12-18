import { defineMessages } from 'react-intl';

export const messages = defineMessages({
  overviewPage: {
    id: 'search-in-files.brick-page.overview',
    defaultMessage: 'Overview',
    description: 'Name of a custom Brick page in the search results',
  },
  examplesPage: {
    id: 'search-in-files.brick-page.examples',
    defaultMessage: 'Usage examples',
    description: 'Name of a custom Brick page in the search results',
  },
  documentationPage: {
    id: 'search-in-files.brick-page.documentation',
    defaultMessage: 'API documentation',
    description: 'Name of a custom Brick page in the search results',
  },
  invalidPattern: {
    id: 'search-in-files.invalid-pattern',
    defaultMessage: 'Invalid regular expression: {reason}',
    description:
      'Shown under the search field when the regular expression is invalid',
  },
  searchFailed: {
    id: 'search-in-files.search-failed',
    defaultMessage: 'The search failed: {reason}',
    description: 'Shown under the search field when the board search fails',
  },
  replaced: {
    id: 'search-in-files.replaced',
    defaultMessage:
      'Replaced {occurrences, plural, one {# occurrence} other {# occurrences}}',
    description: 'Snackbar after Replace all',
  },
  replaceSkipped: {
    id: 'search-in-files.replace-skipped',
    defaultMessage:
      '{files, plural, one {# file was} other {# files were}} not replaced: {files, plural, one {it} other {they}} changed since the search or could not be written.',
    description: 'Snackbar when Replace all could not change some files',
  },
  replaceFailed: {
    id: 'search-in-files.replace-failed',
    defaultMessage: 'Replace all failed. No file was changed.',
    description: 'Snackbar when Replace all could not reach the board',
  },
  undo: {
    id: 'search-in-files.undo',
    defaultMessage: 'Undo',
    description: 'Snackbar action that reverts a dismiss or a replace',
  },
  undoFailed: {
    id: 'search-in-files.undo-failed',
    defaultMessage:
      'Undo failed for {files, plural, one {# file} other {# files}}.',
    description:
      'Snackbar when undoing Replace all could not restore some files',
  },
});
