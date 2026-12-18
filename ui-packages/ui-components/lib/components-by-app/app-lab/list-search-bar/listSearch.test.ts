import { describe, expect, it } from 'vitest';

import { applyListSearch, countListFilters, sortByName } from './listSearch';

type Item = { name: string; description?: string; author: string };

const items: Item[] = [
  { name: 'Camera', description: 'Capture video frames', author: 'Arduino' },
  { name: 'weather', description: 'Read a forecast', author: 'Arduino' },
  { name: 'Air quality', description: 'Sensor data', author: 'App' },
  { name: 'Mood', author: 'acme' },
];

const getText = (item: Item): (string | undefined)[] => [
  item.name,
  item.description,
  item.author,
];

const matchFilter = (
  item: Item,
  groupId: string,
  optionId: string,
): boolean => {
  if (groupId === 'source') {
    return optionId === 'arduino'
      ? item.author === 'Arduino'
      : item.author !== 'Arduino';
  }
  if (groupId === 'letter') {
    return item.name.toLowerCase().startsWith(optionId);
  }
  return false;
};

const names = (list: Item[]): string[] => list.map((item) => item.name);

describe('applyListSearch', () => {
  it('returns every item for an empty query and no filters', () => {
    expect(applyListSearch(items, { query: '', getText })).toEqual(items);
  });

  it('matches the name, case-insensitive', () => {
    expect(names(applyListSearch(items, { query: 'CAM', getText }))).toEqual([
      'Camera',
    ]);
  });

  it('matches the description', () => {
    expect(
      names(applyListSearch(items, { query: 'forecast', getText })),
    ).toEqual(['weather']);
  });

  it('matches the author', () => {
    expect(names(applyListSearch(items, { query: 'acme', getText }))).toEqual([
      'Mood',
    ]);
  });

  it('ignores spaces around the query', () => {
    expect(
      names(applyListSearch(items, { query: '  sensor ', getText })),
    ).toEqual(['Air quality']);
  });

  it('returns nothing when no text matches', () => {
    expect(applyListSearch(items, { query: 'zigbee', getText })).toEqual([]);
  });

  it('limits the list to the checked Source option', () => {
    expect(
      names(
        applyListSearch(items, {
          query: '',
          filters: { source: ['community'] },
          getText,
          matchFilter,
        }),
      ),
    ).toEqual(['Air quality', 'Mood']);
  });

  it('matches any checked option inside one group', () => {
    expect(
      applyListSearch(items, {
        query: '',
        filters: { source: ['arduino', 'community'] },
        getText,
        matchFilter,
      }),
    ).toEqual(items);
  });

  it('requires every group with checked options to match', () => {
    expect(
      names(
        applyListSearch(items, {
          query: '',
          filters: { source: ['arduino'], letter: ['c', 'm'] },
          getText,
          matchFilter,
        }),
      ),
    ).toEqual(['Camera']);
  });

  it('treats empty groups as no filter', () => {
    expect(
      applyListSearch(items, {
        query: '',
        filters: { source: [], letter: [] },
        getText,
        matchFilter,
      }),
    ).toEqual(items);
  });

  it('applies the query and the filters together', () => {
    expect(
      names(
        applyListSearch(items, {
          query: 'a',
          filters: { source: ['arduino'] },
          getText,
          matchFilter,
        }),
      ),
    ).toEqual(['Camera', 'weather']);
  });
});

describe('countListFilters', () => {
  it('sums the checked options across groups', () => {
    expect(countListFilters({ source: ['arduino'], status: ['a', 'b'] })).toBe(
      3,
    );
    expect(countListFilters({})).toBe(0);
    expect(countListFilters()).toBe(0);
  });
});

describe('sortByName', () => {
  it('sorts A–Z ignoring case', () => {
    expect(names(sortByName(items, 'asc'))).toEqual([
      'Air quality',
      'Camera',
      'Mood',
      'weather',
    ]);
  });

  it('sorts Z–A ignoring case', () => {
    expect(names(sortByName(items, 'desc'))).toEqual([
      'weather',
      'Mood',
      'Camera',
      'Air quality',
    ]);
  });

  it('does not change the input array', () => {
    const copy = [...items];
    sortByName(items, 'desc');
    expect(items).toEqual(copy);
  });
});
