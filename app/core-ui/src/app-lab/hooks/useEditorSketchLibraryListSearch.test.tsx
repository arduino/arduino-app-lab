import { SketchLibrary } from '@cloud-editor-mono/infrastructure';
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { useEditorSketchLibraryListSearch } from './useEditorSketchLibraryListSearch';

const libraries: SketchLibrary[] = [
  { id: 'Servo', name: 'Servo' },
  { id: 'Bridge', name: 'RouterBridge', platform: 'arduino:zephyr' },
  { id: 'Motor', name: 'Motor' },
];

describe('useEditorSketchLibraryListSearch', () => {
  it('starts the remote catalogue search and keeps unsupported controls hidden', () => {
    const searchSketchLibraries = vi.fn();
    const { result } = renderHook(() =>
      useEditorSketchLibraryListSearch({
        libraries,
        appLibrariesById: {},
        searchSketchLibraries,
      }),
    );

    expect(searchSketchLibraries).toHaveBeenCalledExactlyOnceWith({
      search: '',
      architecture: 'zephyr',
    });
    expect(result.current.searchBarProps.showSort).toBe(false);
    expect(result.current.searchBarProps.filterGroups).toBeUndefined();

    act(() => result.current.searchBarProps.onSearch('motor'));
    expect(result.current.query).toBe('motor');
    expect(searchSketchLibraries).toHaveBeenLastCalledWith({
      search: 'motor',
      architecture: 'zephyr',
    });
  });

  it('groups installed, available and core entries and retains installed entries outside loaded pages', () => {
    const { result } = renderHook(() =>
      useEditorSketchLibraryListSearch({
        libraries,
        appLibrariesById: { Servo: '1.3.0', Remote: '2.0.0' },
        searchSketchLibraries: vi.fn(),
      }),
    );

    expect(result.current.installed.map(({ id }) => id)).toEqual([
      'Servo',
      'Remote',
    ]);
    expect(result.current.installed[1]).toEqual({
      id: 'Remote',
      name: 'Remote',
      releases: [{ version: '2.0.0' }],
    });
    expect(result.current.available.map(({ id }) => id)).toEqual(['Motor']);
    expect(result.current.core.map(({ id }) => id)).toEqual(['Bridge']);
    expect([...result.current.coreLibraryIds]).toEqual(['Bridge']);
  });

  it('searches missing metadata by id while preserving the results supplied by the API', () => {
    const searchSketchLibraries = vi.fn();
    const { result } = renderHook(() =>
      useEditorSketchLibraryListSearch({
        libraries: [{ id: 'RemoteMatch', name: 'API-ranked match' }],
        appLibrariesById: { Servo: '1.3.0', Remote: '2.0.0' },
        searchSketchLibraries,
      }),
    );

    act(() => result.current.searchBarProps.onSearch('  SERVO  '));

    expect(result.current.installed.map(({ id }) => id)).toEqual(['Servo']);
    expect(result.current.available.map(({ id }) => id)).toEqual([
      'RemoteMatch',
    ]);
  });

  it('uses catalogue metadata when its page arrives without clearing the query or duplicating entries', () => {
    const searchSketchLibraries = vi.fn();
    const { result, rerender } = renderHook(
      ({ catalogue }) =>
        useEditorSketchLibraryListSearch({
          libraries: catalogue,
          appLibrariesById: { Servo: '1.3.0' },
          searchSketchLibraries,
        }),
      { initialProps: { catalogue: [] as SketchLibrary[] } },
    );
    act(() => result.current.searchBarProps.onSearch('servo'));

    const servo = { id: 'Servo', name: 'Servo', sentence: 'Move motors' };
    rerender({ catalogue: [servo] });

    expect(result.current.query).toBe('servo');
    expect(result.current.installed).toEqual([servo]);
    expect(searchSketchLibraries).toHaveBeenCalledTimes(2);
  });

  it('lists the core libraries of the loaded pages in their own section', () => {
    const { result } = renderHook(() =>
      useEditorSketchLibraryListSearch({
        libraries,
        appLibrariesById: { Servo: '1.0.0' },
        searchSketchLibraries: vi.fn(),
      }),
    );

    expect(result.current.installed.map(({ id }) => id)).toEqual(['Servo']);
    expect(result.current.core.map(({ id }) => id)).toEqual(['Bridge']);
    expect(result.current.available.map(({ id }) => id)).toEqual(['Motor']);
    expect([...result.current.coreLibraryIds]).toEqual(['Bridge']);
  });

  it('lists a core library once when two pages return it', () => {
    const { result } = renderHook(() =>
      useEditorSketchLibraryListSearch({
        libraries: [...libraries, libraries[1]],
        appLibrariesById: {},
        searchSketchLibraries: vi.fn(),
      }),
    );

    expect(result.current.core.map(({ id }) => id)).toEqual(['Bridge']);
  });
});
