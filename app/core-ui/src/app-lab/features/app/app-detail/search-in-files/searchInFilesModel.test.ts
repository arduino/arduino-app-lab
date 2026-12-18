import type { AppSearchResult } from '@cloud-editor-mono/domain/src/services/services-by-app/app-lab';
import type { AppBrickListItem } from '@cloud-editor-mono/infrastructure';
import { describe, expect, it } from 'vitest';

import {
  brickPageOf,
  buildReplaceEdits,
  buildSections,
  compileSearch,
  countRows,
  customBricksOf,
  expandReplacement,
  splitPatterns,
} from './searchInFilesModel';

const APP = '/home/arduino/ArduinoApps/my-app';
const LITERAL = { matchCase: false, wholeWord: false, regex: false };
const PAGE_LABELS = {
  overview: 'Overview',
  examples: 'Usage examples',
  documentation: 'API documentation',
};
const CUSTOM_BRICK = {
  id: 'my_brick',
  name: 'My brick',
  author: 'App',
} as AppBrickListItem;
const BUILT_IN_BRICK = {
  id: 'arduino:web_ui',
  name: 'Web UI',
  author: 'Arduino',
} as AppBrickListItem;

const match = (
  line: number,
  start: number,
  end: number,
  preview: string,
  groups?: string[],
) => ({
  line,
  start,
  end,
  preview,
  previewStart: 0,
  groups,
});

const resultOf = (
  files: Record<string, ReturnType<typeof match>[]>,
): AppSearchResult => ({
  files: Object.entries(files).map(([rel, matches]) => ({
    path: `${APP}/${rel}`,
    matches,
  })),
  total: Object.values(files).flat().length,
  truncated: false,
});

const sectionsOf = (
  result: AppSearchResult,
  extra: Partial<Parameters<typeof buildSections>[0]> = {},
): ReturnType<typeof buildSections> =>
  buildSections({
    result,
    appPath: APP,
    customBricks: [CUSTOM_BRICK],
    dismissed: new Set(),
    isRegex: false,
    pageLabels: PAGE_LABELS,
    ...extra,
  });

describe('splitPatterns', () => {
  it('splits on commas and trims each pattern', () => {
    expect(splitPatterns(' *.ino, sketch ,README.md,**')).toEqual([
      '*.ino',
      'sketch',
      'README.md',
      '**',
    ]);
  });

  it('gives no pattern for an empty or blank field', () => {
    expect(splitPatterns('')).toEqual([]);
    expect(splitPatterns(' , ,')).toEqual([]);
  });
});

const count = (text: string, pattern: RegExp): number =>
  text.match(pattern)?.length ?? 0;

describe('compileSearch', () => {
  it('is a case-insensitive literal search by default', () => {
    expect(
      count('Led.on()\nled.off() ledX', compileSearch('led.', LITERAL)),
    ).toBe(2);
  });

  it('honours Match case', () => {
    const re = compileSearch('Led', { ...LITERAL, matchCase: true });
    expect(count('Led led', re)).toBe(1);
  });

  it('puts a word boundary only on the sides where the query ends in a word character', () => {
    const wholeWord = { ...LITERAL, wholeWord: true };
    expect(count('add(x) adder(y)', compileSearch('add(', wholeWord))).toBe(1);
    expect(count('add adder', compileSearch('add', wholeWord))).toBe(1);
  });

  it('throws on an invalid regular expression', () => {
    expect(() => compileSearch('(', { ...LITERAL, regex: true })).toThrow();
  });
});

describe('brickPageOf', () => {
  const ids = new Set(['my_brick']);

  it('maps the pages of a custom Brick', () => {
    expect(brickPageOf('bricks/my_brick/README.md', ids)).toEqual({
      brickId: 'my_brick',
      tab: 'overview',
    });
    expect(brickPageOf('bricks/my_brick/docs/API.md', ids)?.tab).toBe(
      'documentation',
    );
    expect(
      brickPageOf('bricks/my_brick/examples/blink/main.py', ids)?.tab,
    ).toBe('examples');
  });

  it('leaves other files of a Brick, and folders of unknown Bricks, to Files', () => {
    expect(
      brickPageOf('bricks/my_brick/brick_config.yaml', ids),
    ).toBeUndefined();
    expect(brickPageOf('bricks/other/README.md', ids)).toBeUndefined();
    expect(brickPageOf('README.md', ids)).toBeUndefined();
  });
});

describe('buildSections', () => {
  const result = resultOf({
    'python/main.py': [match(1, 0, 3, 'led'), match(4, 2, 5, '  led')],
    'bricks/my_brick/README.md': [match(1, 2, 5, '# led')],
    'bricks/my_brick/examples/a.py': [match(3, 0, 3, 'led')],
    'bricks/my_brick/examples/b.py': [match(1, 0, 3, 'led')],
    'bricks/my_brick/brick_config.yaml': [match(2, 0, 3, 'led')],
  });

  it('groups files and custom Brick pages, one row per page', () => {
    const sections = sectionsOf(result);

    expect(sections.map((s) => s.id)).toEqual(['files', 'bricks']);
    // In the order the search returned the files.
    expect(sections[0].rows.map((r) => r.name)).toEqual([
      'main.py',
      'brick_config.yaml',
    ]);
    // As in the design: a file row shows its name only, no folder.
    expect(sections[0].rows.map((r) => r.detail)).toEqual([
      undefined,
      undefined,
    ]);
    expect(
      sections[1].rows.map((r) => [r.name, r.detail, r.matches.length]),
    ).toEqual([
      ['My brick', 'Overview', 1],
      ['My brick', 'Usage examples', 2],
    ]);
  });

  it('counts a Brick as one file in the summary, whatever its number of pages', () => {
    // main.py, brick_config.yaml and My brick (Overview + Usage examples).
    expect(countRows(sectionsOf(result))).toEqual({ results: 6, files: 3 });
  });

  it('gives a Brick page row the Brick category, for the same pictogram as the Explorer', () => {
    const sections = sectionsOf(
      resultOf({ 'bricks/my_brick/README.md': [match(1, 0, 3, 'add')] }),
      { customBricks: [{ ...CUSTOM_BRICK, category: 'audio' }] },
    );
    expect(sections[0].rows[0]).toMatchObject({
      kind: 'brick-page',
      brickCategory: 'audio',
    });
  });

  it('hides an empty section', () => {
    const sections = sectionsOf(resultOf({ 'a.py': [match(1, 0, 3, 'led')] }));
    expect(sections.map((s) => s.id)).toEqual(['files']);
  });

  it('does not treat a built-in Brick as a Brick with pages', () => {
    const customBricks = customBricksOf([CUSTOM_BRICK, BUILT_IN_BRICK]);
    expect(customBricks.map((b) => b.id)).toEqual(['my_brick']);

    const sections = sectionsOf(
      resultOf({ 'bricks/arduino:web_ui/README.md': [match(1, 0, 3, 'led')] }),
      { customBricks },
    );
    expect(sections.map((s) => s.id)).toEqual(['files']);
  });

  it('leaves dismissed rows and matches out', () => {
    const sections = sectionsOf(result, {
      dismissed: new Set(['brick:examples:my_brick', 'python/main.py:1:0']),
    });
    expect(countRows(sections)).toEqual({ results: 3, files: 3 });
  });

  it('gives each match its replacement while Replace has text', () => {
    const sections = sectionsOf(
      resultOf({ 'a.py': [match(1, 4, 9, 'set(pin_7)', ['pin_7', '7'])] }),
      {
        pattern: compileSearch('pin_(\\d)', { ...LITERAL, regex: true }),
        replaceText: 'PIN$1',
        isRegex: true,
      },
    );
    expect(sections[0].rows[0].matches[0].replacement).toBe('PIN7');

    const literal = sectionsOf(resultOf({ 'a.py': [match(1, 0, 3, 'led')] }), {
      pattern: compileSearch('led', LITERAL),
      replaceText: '$1',
    });
    expect(literal[0].rows[0].matches[0].replacement).toBe('$1');
  });

  it('fills $1 from the groups Go matched, also where JavaScript would not match', () => {
    // JavaScript reads [[:digit:]] as another character class, so it does not match "a5b".
    const sections = sectionsOf(
      resultOf({ 'a.py': [match(1, 0, 3, 'a5b', ['a5b', '5'])] }),
      {
        pattern: compileSearch('a([[:digit:]])b', { ...LITERAL, regex: true }),
        replaceText: 'x$1',
        isRegex: true,
      },
    );
    expect(sections[0].rows[0].matches[0].replacement).toBe('x5');
  });

  it('gives a regex match without groups no replacement, so Replace all skips it', () => {
    const sections = sectionsOf(resultOf({ 'a.py': [match(1, 0, 3, 'a5b')] }), {
      pattern: compileSearch('a(5)b', { ...LITERAL, regex: true }),
      replaceText: 'x$1',
      isRegex: true,
    });
    expect(sections[0].rows[0].matches[0].replacement).toBeUndefined();
    expect(buildReplaceEdits(sections, APP)).toEqual([]);
  });
});

describe('expandReplacement', () => {
  const groups = ['pin_17', 'pin', '17', ''];

  it('fills the tokens String.replace knows', () => {
    expect(expandReplacement('$2-$1 [$&] $$1', groups)).toBe(
      '17-pin [pin_17] $1',
    );
    expect(expandReplacement('$01$3.', groups)).toBe('pin.');
  });

  it('reads two digits only when that group exists, like String.replace', () => {
    expect(expandReplacement('$10 $0 $9', groups)).toBe('pin0 $0 $9');
  });

  it('fills named groups only when the pattern has some', () => {
    expect(expandReplacement('$<n>', groups)).toBe('$<n>');
    expect(expandReplacement('$<n>|$<x>', groups, ['', 'n', '', ''])).toBe(
      'pin|',
    );
  });
});

describe('Replace all edits', () => {
  it('has one edit per file with the expected text, and skips dismissed rows', () => {
    const result = resultOf({
      'a.py': [match(1, 0, 3, 'led = led'), match(1, 6, 9, 'led = led')],
      'b.py': [match(2, 0, 3, 'led')],
    });
    const sections = sectionsOf(result, {
      pattern: compileSearch('led', LITERAL),
      replaceText: 'LED',
      dismissed: new Set(['b.py']),
    });

    expect(buildReplaceEdits(sections, APP)).toEqual([
      {
        path: `${APP}/a.py`,
        replacements: [
          { line: 1, start: 0, end: 3, expected: 'led', text: 'LED' },
          { line: 1, start: 6, end: 9, expected: 'led', text: 'LED' },
        ],
      },
    ]);
  });
});
