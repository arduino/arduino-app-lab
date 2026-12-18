import { escapeRegExp } from '@cloud-editor-mono/common';
import type {
  AppFileReplace,
  AppSearchMatch,
  AppSearchResult,
} from '@cloud-editor-mono/domain/src/services/services-by-app/app-lab';
import {
  type AppBrickListItem,
  isLocalBrick,
} from '@cloud-editor-mono/infrastructure';
import type {
  BrickDetailTabId,
  SearchInFilesMatch,
  SearchInFilesRow,
  SearchInFilesSection,
  SearchInFilesToggles,
} from '@cloud-editor-mono/ui-components/lib/components-by-app/app-lab';

// The comma-separated patterns of an include or exclude field; empty means no filter.
export const splitPatterns = (text: string): string[] =>
  text
    .split(',')
    .map((pattern) => pattern.trim())
    .filter(Boolean);

const isWordChar = (char: string | undefined): boolean =>
  !!char && /[A-Za-z0-9_]/.test(char);

// Checks the pattern before the search. Throws on an invalid regular expression.
export const compileSearch = (
  query: string,
  options: SearchInFilesToggles,
): RegExp => {
  let source = options.regex ? query : escapeRegExp(query);
  if (options.wholeWord) {
    if (options.regex) {
      source = `\\b(?:${source})\\b`;
    } else {
      // A boundary only where the query ends in a word character, so "add(" still matches.
      if (isWordChar(query[0])) source = `\\b${source}`;
      if (isWordChar(query[query.length - 1])) source = `${source}\\b`;
    }
  }
  return new RegExp(source, options.matchCase ? 'g' : 'gi');
};

export type BrickPageTab = Extract<
  BrickDetailTabId,
  'overview' | 'examples' | 'documentation'
>;

export type BrickPage = { brickId: string; tab: BrickPageTab };

// A custom Brick's pages: README.md is the Overview, docs/API.md the API documentation, examples/ the usage examples.
export const brickPageOf = (
  relPath: string,
  customBrickIds: Set<string>,
): BrickPage | undefined => {
  const match = /^bricks\/([^/]+)\/(.+)$/.exec(relPath);
  if (!match || !customBrickIds.has(match[1])) return undefined;
  const [, brickId, rest] = match;
  if (rest === 'README.md') return { brickId, tab: 'overview' };
  if (rest === 'docs/API.md') return { brickId, tab: 'documentation' };
  if (rest.startsWith('examples/')) return { brickId, tab: 'examples' };
  return undefined;
};

// Bricks the app defines itself, in its own `bricks/` folder.
export const customBricksOf = (
  appBricks: AppBrickListItem[] | undefined,
): AppBrickListItem[] =>
  (appBricks ?? []).filter(
    (brick): brick is AppBrickListItem & { id: string } =>
      !!brick.id && isLocalBrick(brick),
  );

const BRICK_ROW_PREFIX = 'brick:';

// The tab goes first: a brick id may hold any character.
const brickRowId = (page: BrickPage): string =>
  `${BRICK_ROW_PREFIX}${page.tab}:${page.brickId}`;

const parseBrickRowId = (id: string): BrickPage | undefined => {
  if (!id.startsWith(BRICK_ROW_PREFIX)) return undefined;
  const rest = id.slice(BRICK_ROW_PREFIX.length);
  const colon = rest.indexOf(':');
  return {
    tab: rest.slice(0, colon) as BrickPageTab,
    brickId: rest.slice(colon + 1),
  };
};

export const matchId = (relPath: string, match: AppSearchMatch): string =>
  `${relPath}:${match.line}:${match.start}`;

// Fills a replacement template like String.replace does ($$, $&, $1-$99, $<name>) from the groups Go matched.
// $` and $' stay literal: the backend sends the match, not the whole line.
export const expandReplacement = (
  template: string,
  groups: string[],
  groupNames: string[] = [],
): string =>
  template.replace(
    /\$(\$|&|\d{1,2}|<([^>]*)>)/g,
    (token, key: string, name: string | undefined) => {
      if (key === '$') return '$';
      if (key === '&') return groups[0] ?? '';
      if (name !== undefined) {
        if (!groupNames.some(Boolean)) return token;
        const index = groupNames.indexOf(name);
        return index > 0 ? groups[index] ?? '' : '';
      }
      const count = groups.length - 1;
      const two = Number(key);
      if (key.length === 2 && two >= 1 && two <= count) return groups[two];
      const one = Number(key[0]);
      if (one >= 1 && one <= count) return groups[one] + key.slice(1);
      return token;
    },
  );

// Undefined skips the match: without Go's groups the template cannot be filled.
const replacementOf = (
  match: AppSearchMatch,
  replaceText: string,
  isRegex: boolean,
  groupNames: string[] | undefined,
): string | undefined => {
  if (!isRegex) return replaceText;
  if (!match.groups) return undefined;
  return expandReplacement(replaceText, match.groups, groupNames);
};

export type BuildSectionsParams = {
  result: AppSearchResult;
  appPath: string;
  customBricks: AppBrickListItem[];
  dismissed: Set<string>;
  pattern?: RegExp;
  // Set while Replace has text: every match carries its replacement.
  replaceText?: string;
  isRegex: boolean;
  pageLabels: Record<BrickPageTab, string>;
};

const toRelPath = (absPath: string, appPath: string): string =>
  absPath.startsWith(`${appPath}/`)
    ? absPath.slice(appPath.length + 1)
    : absPath;

const BRICK_PAGE_ORDER: BrickPageTab[] = [
  'overview',
  'examples',
  'documentation',
];

// One row per file, and per custom Brick page; dismissed rows and matches are left out.
export const buildSections = ({
  result,
  appPath,
  customBricks,
  dismissed,
  pattern,
  replaceText,
  isRegex,
  pageLabels,
}: BuildSectionsParams): SearchInFilesSection[] => {
  const brickIds = new Set(customBricks.map((brick) => brick.id as string));
  const brickNames = new Map(
    customBricks.map((brick) => [brick.id as string, brick.name || brick.id]),
  );
  const brickCategories = new Map(
    customBricks.map((brick) => [brick.id as string, brick.category]),
  );
  const fileRows: SearchInFilesRow[] = [];
  const brickRows = new Map<string, SearchInFilesRow>();

  result.files.forEach((file) => {
    const relPath = toRelPath(file.path, appPath);
    const page = brickPageOf(relPath, brickIds);
    const rowId = page ? brickRowId(page) : relPath;
    if (dismissed.has(rowId)) return;
    const matches: SearchInFilesMatch[] = file.matches
      .map((match) => ({
        id: matchId(relPath, match),
        path: relPath,
        ...match,
        replacement:
          replaceText !== undefined && pattern
            ? replacementOf(match, replaceText, isRegex, result.groupNames)
            : undefined,
      }))
      .filter((match) => !dismissed.has(match.id));
    if (!matches.length) return;

    if (!page) {
      const slash = relPath.lastIndexOf('/');
      fileRows.push({
        id: rowId,
        kind: 'file',
        name: relPath.slice(slash + 1),
        fileName: relPath.slice(slash + 1),
        matches,
      });
      return;
    }
    const existing = brickRows.get(rowId);
    if (existing) {
      existing.matches.push(...matches);
      return;
    }
    brickRows.set(rowId, {
      id: rowId,
      kind: 'brick-page',
      name: brickNames.get(page.brickId) ?? page.brickId,
      detail: pageLabels[page.tab],
      brickCategory: brickCategories.get(page.brickId),
      fileName: relPath,
      matches,
    });
  });

  const brickRowList = [...brickRows.values()].sort((a, b) => {
    const pageA = parseBrickRowId(a.id) as BrickPage;
    const pageB = parseBrickRowId(b.id) as BrickPage;
    if (pageA.brickId !== pageB.brickId) {
      return (
        a.name.localeCompare(b.name) ||
        pageA.brickId.localeCompare(pageB.brickId)
      );
    }
    return (
      BRICK_PAGE_ORDER.indexOf(pageA.tab) - BRICK_PAGE_ORDER.indexOf(pageB.tab)
    );
  });

  const sections: SearchInFilesSection[] = [];
  if (fileRows.length) sections.push({ id: 'files', rows: fileRows });
  if (brickRowList.length) sections.push({ id: 'bricks', rows: brickRowList });
  return sections;
};

export const brickPageOfRow = (
  row: SearchInFilesRow,
): BrickPage | undefined => {
  if (row.kind !== 'brick-page') return undefined;
  return parseBrickRowId(row.id);
};

// A Brick counts as one file: its pages are tabs of the same Brick.
export const countRows = (
  sections: SearchInFilesSection[],
): { results: number; files: number } => {
  const files = new Set<string>();
  let results = 0;
  sections.forEach((section) =>
    section.rows.forEach((row) => {
      results += row.matches.length;
      const brick = parseBrickRowId(row.id);
      files.add(brick ? `${BRICK_ROW_PREFIX}${brick.brickId}` : row.id);
    }),
  );
  return { results, files: files.size };
};

// The edits for Replace all, one per file, from the listed (not dismissed) matches.
export const buildReplaceEdits = (
  sections: SearchInFilesSection[],
  appPath: string,
): AppFileReplace[] => {
  const byPath = new Map<string, AppFileReplace>();
  sections.forEach((section) =>
    section.rows.forEach((row) =>
      row.matches.forEach((match) => {
        if (match.replacement === undefined) return;
        const absPath = `${appPath}/${match.path}`;
        const edit = byPath.get(absPath) ?? { path: absPath, replacements: [] };
        const from = match.start - match.previewStart;
        edit.replacements.push({
          line: match.line,
          start: match.start,
          end: match.end,
          expected: match.preview.slice(from, from + (match.end - match.start)),
          text: match.replacement,
        });
        byPath.set(absPath, edit);
      }),
    ),
  );
  return [...byPath.values()];
};
