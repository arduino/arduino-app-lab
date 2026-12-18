import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  act,
  renderHook as renderHookWithoutClient,
  RenderHookOptions,
  RenderHookResult,
  waitFor,
} from '@testing-library/react';
import { createElement, ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  BRICK_SOURCE_GROUP,
  BRICK_STATUS_GROUP,
  useBrickListSearch,
  useBrickSourceFilterGroup,
  useBrickStatusFilterGroup,
  useEditorBrickListSearch,
} from './useBrickListSearch';

vi.mock(
  '@cloud-editor-mono/domain/src/services/services-by-app/app-lab',
  async () => {
    const actual = await vi.importActual<
      typeof import('@cloud-editor-mono/domain/src/services/services-by-app/app-lab')
    >('@cloud-editor-mono/domain/src/services/services-by-app/app-lab');

    return {
      ...actual,
      getBricks: vi.fn(),
      isBrickVersionsAvailable: vi.fn(() => false),
    };
  },
);

const domainServices = vi.mocked(
  await import(
    '@cloud-editor-mono/domain/src/services/services-by-app/app-lab'
  ),
);

afterEach(() => {
  vi.clearAllMocks();
  domainServices.isBrickVersionsAvailable.mockReturnValue(false);
});

const renderHook = <Result, Props>(
  callback: (props: Props) => Result,
  options: Omit<RenderHookOptions<Props>, 'wrapper'> = {},
): RenderHookResult<Result, Props> => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return renderHookWithoutClient(callback, {
    ...options,
    wrapper: ({ children }: { children: ReactNode }) =>
      createElement(QueryClientProvider, { client }, children),
  });
};

const bricks = [
  {
    id: 'cam',
    name: 'Camera',
    description: 'Capture frames',
    author: 'Arduino',
  },
  { id: 'air', name: 'Air quality', description: 'Sensor', author: 'App' },
  { id: 'mood', name: 'Mood', description: 'Face mood', author: 'acme' },
];

const ids = (list: { id: string }[]): string[] => list.map((b) => b.id);

describe('useBrickListSearch', () => {
  it('returns every brick and A–Z before any search', () => {
    const { result } = renderHook(() => useBrickListSearch(bricks));

    expect(ids(result.current.visible)).toEqual(['cam', 'air', 'mood']);
    expect(result.current.sortOrder).toBe('asc');
    expect(result.current.query).toBe('');
  });

  it('passes no filter groups by default, so no filter button shows', () => {
    const { result } = renderHook(() => useBrickListSearch(bricks));
    expect(result.current.searchBarProps.filterGroups).toBeUndefined();
  });

  it('searches name, description and author', () => {
    const { result } = renderHook(() => useBrickListSearch(bricks));

    act(() => result.current.searchBarProps.onSearch('acme'));
    expect(ids(result.current.visible)).toEqual(['mood']);
    expect(result.current.query).toBe('acme');

    act(() => result.current.searchBarProps.onSearch('sensor'));
    expect(ids(result.current.visible)).toEqual(['air']);
  });

  it('keeps the sort order the bar reports', () => {
    const { result } = renderHook(() => useBrickListSearch(bricks));
    act(() => result.current.searchBarProps.onSortOrderChange?.('desc'));
    expect(result.current.sortOrder).toBe('desc');
    expect(result.current.searchBarProps.sortOrder).toBe('desc');
  });

  it('maps Source: Arduino is author "Arduino", Community is every other', () => {
    const { result } = renderHook(() => {
      const group = useBrickSourceFilterGroup();
      return useBrickListSearch(bricks, { filterGroups: [group] });
    });
    expect(result.current.searchBarProps.filterGroups?.[0].id).toBe(
      BRICK_SOURCE_GROUP,
    );

    act(() =>
      result.current.searchBarProps.onFiltersChange?.({
        [BRICK_SOURCE_GROUP]: ['community'],
      }),
    );
    expect(ids(result.current.visible)).toEqual(['air', 'mood']);

    act(() =>
      result.current.searchBarProps.onFiltersChange?.({
        [BRICK_SOURCE_GROUP]: ['arduino'],
      }),
    );
    expect(ids(result.current.visible)).toEqual(['cam']);
  });

  it('maps Status to the brick status, and a brick with none matches neither', () => {
    const withStatus = [
      { id: 'cam', name: 'Camera', status: 'installed' },
      { id: 'mood', name: 'Mood', status: 'not-installed' },
      { id: 'air', name: 'Air quality' },
    ];
    const { result } = renderHook(() => {
      const group = useBrickStatusFilterGroup();
      return useBrickListSearch(withStatus, { filterGroups: [group] });
    });
    expect(
      result.current.searchBarProps.filterGroups?.[0].options.map(
        (o) => o.label,
      ),
    ).toEqual(['Installed', 'Not installed']);

    act(() =>
      result.current.searchBarProps.onFiltersChange?.({
        [BRICK_STATUS_GROUP]: ['installed'],
      }),
    );
    expect(ids(result.current.visible)).toEqual(['cam']);

    act(() =>
      result.current.searchBarProps.onFiltersChange?.({
        [BRICK_STATUS_GROUP]: ['not-installed'],
      }),
    );
    expect(ids(result.current.visible)).toEqual(['mood']);
  });
});

describe('useBrickListSearch with CLI 0.15.0-rc.4 Bricks', () => {
  // As `mapBrickResponse` returns them: the CLI sends `source` and no
  // `status`, and a local Brick has no author.
  const rc4Bricks = [
    {
      id: 'arduino:camera',
      name: 'Camera',
      author: 'Arduino',
      source: 'builtin' as const,
      status: 'installed',
    },
    {
      id: 'arduino:lora',
      name: 'LoRa',
      author: 'Arduino',
      source: 'index' as const,
      status: 'not-installed',
    },
    {
      id: 'acme:mood',
      name: 'Mood',
      author: 'acme',
      source: 'index' as const,
      status: 'installed',
    },
    {
      id: 'sorter',
      name: 'Sorter',
      source: 'local' as const,
      status: 'installed',
    },
  ];

  const renderWithFilters = (): RenderHookResult<
    ReturnType<typeof useBrickListSearch<typeof rc4Bricks[number]>>,
    unknown
  > =>
    renderHook(() => {
      const source = useBrickSourceFilterGroup();
      const status = useBrickStatusFilterGroup();
      return useBrickListSearch(rc4Bricks, { filterGroups: [source, status] });
    });

  it('filters Source on `source`, not on the author', () => {
    const { result } = renderWithFilters();

    act(() =>
      result.current.searchBarProps.onFiltersChange?.({
        [BRICK_SOURCE_GROUP]: ['arduino'],
      }),
    );
    expect(ids(result.current.visible)).toEqual(['arduino:camera']);

    act(() =>
      result.current.searchBarProps.onFiltersChange?.({
        [BRICK_SOURCE_GROUP]: ['community'],
      }),
    );
    expect(ids(result.current.visible)).toEqual([
      'arduino:lora',
      'acme:mood',
      'sorter',
    ]);
  });

  it('combines Source and Status', () => {
    const { result } = renderWithFilters();

    act(() =>
      result.current.searchBarProps.onFiltersChange?.({
        [BRICK_SOURCE_GROUP]: ['community'],
        [BRICK_STATUS_GROUP]: ['installed'],
      }),
    );
    expect(ids(result.current.visible)).toEqual(['acme:mood', 'sorter']);

    act(() =>
      result.current.searchBarProps.onFiltersChange?.({
        [BRICK_SOURCE_GROUP]: ['community'],
        [BRICK_STATUS_GROUP]: ['not-installed'],
      }),
    );
    expect(ids(result.current.visible)).toEqual(['arduino:lora']);
  });
});

describe('useEditorBrickListSearch', () => {
  const appBricks = [
    bricks[2],
    { id: 'custom-z', name: 'Zulu', author: 'App' },
    { id: 'custom-a', name: 'Alpha', author: 'App' },
  ];

  it('splits Added and Available, including app custom bricks outside the catalogue', () => {
    const { result } = renderHook(() =>
      useEditorBrickListSearch(bricks, appBricks),
    );

    expect(result.current.added.map((brick) => brick.id)).toEqual([
      'custom-a',
      'mood',
      'custom-z',
    ]);
    expect(result.current.available.map((brick) => brick.id)).toEqual([
      'air',
      'cam',
    ]);
  });

  it('sorts the Bricks inside Added and inside Available in the selected order', () => {
    const { result } = renderHook(() =>
      useEditorBrickListSearch(bricks, appBricks),
    );

    act(() => result.current.searchBarProps.onSortOrderChange?.('desc'));

    expect(result.current.available.map((brick) => brick.id)).toEqual([
      'cam',
      'air',
    ]);
    expect(result.current.added.map((brick) => brick.id)).toEqual([
      'custom-z',
      'mood',
      'custom-a',
    ]);
  });

  it('reuses author search and the Source filter across both sections', () => {
    const { result } = renderHook(() =>
      useEditorBrickListSearch(bricks, appBricks),
    );
    act(() => result.current.searchBarProps.onSearch('app'));

    expect(result.current.added.map((brick) => brick.id)).toEqual([
      'custom-a',
      'custom-z',
    ]);
    expect(result.current.available.map((brick) => brick.id)).toEqual(['air']);

    act(() => {
      result.current.searchBarProps.onSearch('');
      result.current.searchBarProps.onFiltersChange?.({
        [BRICK_SOURCE_GROUP]: ['arduino'],
      });
    });

    expect(result.current.added).toEqual([]);
    expect(result.current.available.map((brick) => brick.id)).toEqual(['cam']);
  });

  it('keeps the description of an added Brick and searches it', () => {
    const appBricks = [
      { id: 'cam', name: 'Camera', author: 'Arduino', description: 'Frames' },
      { id: 'custom-a', name: 'Alpha', author: 'App', description: 'Sorts' },
    ];
    const { result } = renderHook(() =>
      useEditorBrickListSearch(bricks, appBricks),
    );

    expect(
      result.current.added.map(({ id, description }) => ({ id, description })),
    ).toEqual([
      { id: 'custom-a', description: 'Sorts' },
      { id: 'cam', description: 'Frames' },
    ]);

    act(() => result.current.searchBarProps.onSearch('sorts'));

    expect(result.current.added.map((brick) => brick.id)).toEqual(['custom-a']);
  });

  it('moves an added brick between sections without clearing the search', () => {
    const { result, rerender } = renderHook(
      ({ added }) => useEditorBrickListSearch(bricks, added),
      { initialProps: { added: bricks.slice(1) } },
    );
    act(() => result.current.searchBarProps.onSearch('capture'));
    expect(result.current.available.map((brick) => brick.id)).toEqual(['cam']);

    rerender({ added: bricks });

    expect(result.current.query).toBe('capture');
    expect(result.current.added.map((brick) => brick.id)).toEqual(['cam']);
    expect(result.current.available).toEqual([]);
  });
});

describe('search through the CLI', () => {
  const useRemoteSearch = (): void => {
    domainServices.isBrickVersionsAvailable.mockReturnValue(true);
  };

  it('shows the Bricks GET /v1/bricks?query= returns, also when the local text does not match', async () => {
    useRemoteSearch();
    domainServices.getBricks.mockResolvedValue([{ id: 'mood' }]);
    const { result } = renderHook(() => useBrickListSearch(bricks));

    act(() => result.current.searchBarProps.onSearch(' mood:face '));

    expect(domainServices.getBricks).toHaveBeenCalledWith({
      query: 'mood:face',
    });
    await waitFor(() => expect(ids(result.current.visible)).toEqual(['mood']));
  });

  it('applies the local filters to the CLI result', async () => {
    useRemoteSearch();
    domainServices.getBricks.mockResolvedValue([{ id: 'cam' }, { id: 'mood' }]);
    const { result } = renderHook(() => {
      const group = useBrickSourceFilterGroup();
      return useBrickListSearch(bricks, { filterGroups: [group] });
    });

    act(() => {
      result.current.searchBarProps.onSearch('m');
      result.current.searchBarProps.onFiltersChange?.({
        [BRICK_SOURCE_GROUP]: ['community'],
      });
    });

    await waitFor(() => expect(ids(result.current.visible)).toEqual(['mood']));
  });

  it('searches locally when the CLI has no versions API, which also means no query parameter', () => {
    domainServices.getBricks.mockResolvedValue([]);
    const { result } = renderHook(() => useBrickListSearch(bricks));

    act(() => result.current.searchBarProps.onSearch('acme'));

    expect(domainServices.getBricks).not.toHaveBeenCalled();
    expect(ids(result.current.visible)).toEqual(['mood']);
  });

  it('searches locally when the request fails', async () => {
    useRemoteSearch();
    domainServices.getBricks.mockRejectedValue(new Error('offline'));
    const { result } = renderHook(() => useBrickListSearch(bricks));

    act(() => result.current.searchBarProps.onSearch('acme'));

    await waitFor(() => expect(domainServices.getBricks).toHaveBeenCalled());
    await waitFor(() => expect(ids(result.current.visible)).toEqual(['mood']));
  });

  it('sends no request without a query', () => {
    useRemoteSearch();
    const { result } = renderHook(() => useBrickListSearch(bricks));

    act(() => result.current.searchBarProps.onSearch('   '));

    expect(domainServices.getBricks).not.toHaveBeenCalled();
    expect(ids(result.current.visible)).toEqual(['cam', 'air', 'mood']);
  });

  it('in the editor, searches App Bricks outside the catalogue locally', async () => {
    useRemoteSearch();
    domainServices.getBricks.mockResolvedValue([{ id: 'cam' }]);
    const appBricks = [
      bricks[0],
      { id: 'custom-a', name: 'Alpha camera', author: 'App' },
      { id: 'custom-b', name: 'Beta', author: 'App' },
    ];
    const { result } = renderHook(() =>
      useEditorBrickListSearch(bricks, appBricks),
    );

    act(() => result.current.searchBarProps.onSearch('camera'));

    await waitFor(() =>
      expect(result.current.added.map((brick) => brick.id)).toEqual([
        'custom-a',
        'cam',
      ]),
    );
    expect(result.current.available).toEqual([]);
  });
});
