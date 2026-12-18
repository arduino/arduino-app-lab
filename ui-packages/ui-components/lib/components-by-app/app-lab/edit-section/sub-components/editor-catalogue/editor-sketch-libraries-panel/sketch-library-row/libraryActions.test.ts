import { SketchLibrary } from '@cloud-editor-mono/infrastructure';
import { describe, expect, it } from 'vitest';

import { getLibraryAction, getVersionItems } from './libraryActions';

const releases = (
  ...versions: (string | undefined)[]
): SketchLibrary['releases'] =>
  versions.map((version) => ({ version })) as SketchLibrary['releases'];

const ids = (items: { id: string; label: string }[]): string[] =>
  items.map((item) => item.id);

describe('getVersionItems', () => {
  it('lists each version once when the API repeats a release', () => {
    expect(ids(getVersionItems(releases('2.0.0', '1.0.0', '2.0.0')))).toEqual([
      '2.0.0',
      '1.0.0',
    ]);
  });

  it('uses the version as both id and label', () => {
    expect(getVersionItems(releases('1.0.0'))).toEqual([
      { id: '1.0.0', label: '1.0.0' },
    ]);
  });

  it('puts an installed version missing from the releases first', () => {
    expect(ids(getVersionItems(releases('2.0.0', '1.0.0'), '0.9.0'))).toEqual([
      '0.9.0',
      '2.0.0',
      '1.0.0',
    ]);
  });

  it('does not repeat an installed version that is in the releases', () => {
    expect(ids(getVersionItems(releases('2.0.0', '1.0.0'), '1.0.0'))).toEqual([
      '2.0.0',
      '1.0.0',
    ]);
  });

  it('returns no items for undefined or empty releases', () => {
    expect(getVersionItems(undefined)).toEqual([]);
    expect(getVersionItems(releases())).toEqual([]);
  });

  it('returns only the installed version when there are no releases', () => {
    expect(ids(getVersionItems(undefined, '1.0.0'))).toEqual(['1.0.0']);
  });

  it('skips a release without a version', () => {
    expect(ids(getVersionItems(releases('2.0.0', undefined, '')))).toEqual([
      '2.0.0',
    ]);
  });
});

describe('getLibraryAction', () => {
  it('returns install when no version is installed', () => {
    expect(getLibraryAction(undefined, '1.0.0')).toBe('install');
    expect(getLibraryAction(undefined, undefined)).toBe('install');
  });

  it('returns remove when the selected version is the installed one', () => {
    expect(getLibraryAction('1.0.0', '1.0.0')).toBe('remove');
  });

  it('returns switch when the selected version differs', () => {
    expect(getLibraryAction('1.0.0', '2.0.0')).toBe('switch');
  });
});
