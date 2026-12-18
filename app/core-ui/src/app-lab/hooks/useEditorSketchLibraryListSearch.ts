import {
  ListLibrariesParams,
  SketchLibrary,
} from '@cloud-editor-mono/infrastructure';
import {
  applyListSearch,
  ListSearchBarProps,
  useI18n,
} from '@cloud-editor-mono/ui-components/lib/components-by-app/app-lab';
import { useEffect, useMemo } from 'react';

import { CORE_LIBRARY_PLATFORM } from '../utils/sketchLibraries';
import { messages } from './messages';
import { useListSearch } from './useListSearch';

const LIBRARY_ARCHITECTURE = 'zephyr';

interface UseEditorSketchLibraryListSearchOptions {
  libraries?: SketchLibrary[];
  appLibrariesById: Record<string, string>;
  searchSketchLibraries: (query: ListLibrariesParams['query']) => void;
}

interface UseEditorSketchLibraryListSearch {
  searchBarProps: ListSearchBarProps;
  query: string;
  installed: SketchLibrary[];
  available: SketchLibrary[];
  core: SketchLibrary[];
  coreLibraryIds: ReadonlySet<string>;
}

export const useEditorSketchLibraryListSearch = ({
  libraries,
  appLibrariesById,
  searchSketchLibraries,
}: UseEditorSketchLibraryListSearchOptions): UseEditorSketchLibraryListSearch => {
  const { formatMessage } = useI18n();
  const { query, searchBarProps } = useListSearch({
    placeholder: formatMessage(messages.sketchLibrarySearchPlaceholder),
    showSort: false,
  });

  useEffect(() => {
    searchSketchLibraries({
      search: query,
      architecture: LIBRARY_ARCHITECTURE,
    });
  }, [query, searchSketchLibraries]);

  const sections = useMemo(() => {
    const catalogue = libraries ?? [];
    const core: SketchLibrary[] = [];
    const coreLibraryIds = new Set<string>();
    const catalogueIds = new Set(catalogue.map((library) => library.id));
    // Installed entries remain removable before their catalogue page is loaded.
    const missingInstalled: SketchLibrary[] = Object.entries(appLibrariesById)
      .filter(([id]) => !catalogueIds.has(id))
      .map(([id, version]) => ({ id, name: id, releases: [{ version }] }));
    const installed: SketchLibrary[] = [];
    const available: SketchLibrary[] = [];
    for (const library of catalogue) {
      if (library.platform === CORE_LIBRARY_PLATFORM) {
        if (library.id && !coreLibraryIds.has(library.id)) {
          coreLibraryIds.add(library.id);
          core.push(library);
        }
        continue;
      }
      const isInstalled = !!appLibrariesById[library.id ?? ''];
      (isInstalled ? installed : available).push(library);
    }
    installed.push(
      ...applyListSearch(missingInstalled, {
        query,
        getText: (library) => [library.id],
      }),
    );
    return { installed, available, core, coreLibraryIds };
  }, [libraries, appLibrariesById, query]);

  return { searchBarProps, query, ...sections };
};
