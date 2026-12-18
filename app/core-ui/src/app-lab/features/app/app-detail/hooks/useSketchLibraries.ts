import { assertNonNull } from '@cloud-editor-mono/common';
import {
  addAppSketchLibrary,
  deleteAppSketchLibrary,
  getAppSketchLibraries,
  getSketchLibraries,
} from '@cloud-editor-mono/domain/src/services/services-by-app/app-lab';
import {
  LibraryListResponse,
  ListLibrariesParams,
  SketchLibrary,
} from '@cloud-editor-mono/infrastructure';
import {
  InfiniteData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useState } from 'react';

import { BoardScopedQuery } from '../../../../boardScopedQuery';

// A board on a Wi-Fi network without internet can leave the search request
// open with no reply. The limit turns that into an error the panel can show.
export const LIBRARY_SEARCH_TIMEOUT_MS = 30_000;

const PAGE_SIZE = 50;

const withTimeout = <T>(promise: Promise<T>, ms: number): Promise<T> =>
  new Promise<T>((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error(`Library search timed out after ${ms} ms`)),
      ms,
    );
    promise.then(resolve, reject).finally(() => clearTimeout(timer));
  });

interface LibraryToAdd {
  id: string;
  version?: string;
}

const toLibraryRef = (id: string, version?: string): string =>
  version ? `${id}@${version}` : id;

export interface UseSketchLibraries {
  libraries?: SketchLibrary[];
  librarySearchIsLoading: boolean;
  librarySearchError: boolean;
  // Goes up by one on every failed request, even when a retry fails in the
  // same render that started it and the other flags stay unchanged.
  librarySearchErrorCount: number;
  retryLibrarySearch: () => void;
  searchSketchLibraries: (query: ListLibrariesParams['query']) => void;
  hasMoreLibraries: boolean;
  fetchMoreLibraries: () => void;
  librarySearchIsFetchingMore: boolean;
  appLibraries?: Array<{ id: string; version: string }>;
  appLibrariesById: Record<string, string>;
  appLibrariesAreLoading: boolean;
  installingLibraryId?: string;
  // Without a version the API installs the latest release.
  addSketchLibrary: (id: string, version?: string) => void;
  deletingLibraryId?: string;
  deleteSketchLibrary: (id: string, version: string) => Promise<boolean>;
}

export interface AddedSketchLibrary {
  name: string;
  // Read back from the app after the add, so it is set even when the request
  // named no version.
  version?: string;
  // Set when the library was already in the app, so the add switched versions.
  previousVersion?: string;
}

export interface DeletedSketchLibrary {
  name: string;
  version: string;
}

type AppSketchLibraries = Array<{ id: string; version: string }>;

interface UseSketchLibrariesParams {
  appId?: string;
  // `undefined`: the sketch folder listing is loading or failed.
  hasSketch?: boolean;
  refetchSketchYaml?: () => Promise<unknown>;
  onAddSuccess?: (library: AddedSketchLibrary) => void;
  onAddError?: () => void;
  onDeleteSuccess?: (library: DeletedSketchLibrary) => void;
  onDeleteError?: () => void;
}

export const useSketchLibraries = ({
  appId,
  hasSketch,
  refetchSketchYaml,
  onAddSuccess,
  onAddError,
  onDeleteSuccess,
  onDeleteError,
}: UseSketchLibrariesParams): UseSketchLibraries => {
  const queryClient = useQueryClient();

  const [searchParams, setSearchParams] = useState<
    ListLibrariesParams['query'] | null
  >(null);

  const {
    data,
    isFetching: librarySearchIsFetching,
    isError: catalogueSearchError,
    errorUpdateCount: catalogueErrorCount,
    refetch: refetchLibrarySearch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
  } = useInfiniteQuery<
    LibraryListResponse,
    Error,
    InfiniteData<LibraryListResponse, number>,
    [string, ListLibrariesParams['query'] | null],
    number
  >({
    queryKey: [BoardScopedQuery.LIST_SKETCH_LIBRARIES, searchParams],
    queryFn: async ({ pageParam, queryKey }): Promise<LibraryListResponse> => {
      const [, query] = queryKey;
      return withTimeout(
        getSketchLibraries({
          query: {
            ...query,
            page: pageParam,
            limit: PAGE_SIZE,
          },
        }),
        LIBRARY_SEARCH_TIMEOUT_MS,
      );
    },
    initialPageParam: 1,
    getNextPageParam: (response) => {
      const { page = 1, total_pages = 1 } = response.pagination || {};
      return page < total_pages ? page + 1 : undefined;
    },
    enabled: searchParams !== null,
  });

  // isLoading stays false while a failed search is retried; the panel must
  // show the skeleton then too, not the old error.
  const catalogueIsLoading = librarySearchIsFetching && !data;

  const searchSketchLibraries = useCallback(
    (params: ListLibrariesParams['query']): void => {
      setSearchParams(params);
    },
    [],
  );

  // After a failed page the panel would request it again as soon as its
  // marker is visible, with no retry delay. The snackbar's Try again refetches
  // the search, which clears the error and turns loading back on.
  const hasMoreLibraries = !!hasNextPage && !isFetchNextPageError;

  const fetchMoreLibraries = useCallback((): void => {
    const canFetchMore = hasMoreLibraries && !isFetchingNextPage;
    if (canFetchMore) {
      void fetchNextPage();
    }
  }, [hasMoreLibraries, isFetchingNextPage, fetchNextPage]);

  const libraries = useMemo(
    () =>
      data?.pages.flatMap((page) =>
        page.libraries ? page.libraries.filter(Boolean) : [],
      ),
    [data?.pages],
  );

  const {
    data: cachedAppLibraries,
    isLoading: appLibrariesAreLoading,
    isError: appLibrariesError,
    errorUpdateCount: appLibrariesErrorCount,
    refetch: refetchAppLibraries,
  } = useQuery({
    queryKey: [BoardScopedQuery.APP_SKETCH_LIBRARIES, appId],

    queryFn: async (): Promise<AppSketchLibraries | undefined> => {
      if (appId) {
        const resp = await getAppSketchLibraries(appId);
        return resp.libraries.map((libRef) => {
          const [id, version] = libRef.split('@');
          return { id, version };
        });
      }
    },
    enabled: !!appId && hasSketch === true,
  });

  const librarySearchIsLoading = catalogueIsLoading || appLibrariesAreLoading;
  const librarySearchError = catalogueSearchError || appLibrariesError;
  const librarySearchErrorCount = catalogueErrorCount + appLibrariesErrorCount;
  const retryLibrarySearch = useCallback((): void => {
    void refetchLibrarySearch();
    if (appLibrariesError) {
      void refetchAppLibraries();
    }
  }, [refetchLibrarySearch, appLibrariesError, refetchAppLibraries]);

  // A disabled query keeps its last data. Without a sketch that list names
  // libraries the daemon can no longer remove, and a sketch added later would
  // show it until its first request returns. A listing that failed says
  // nothing about the sketch, so the last list stays.
  const appLibraries = hasSketch === false ? undefined : cachedAppLibraries;
  useEffect(() => {
    if (hasSketch === false && appId) {
      void queryClient.resetQueries({
        queryKey: [BoardScopedQuery.APP_SKETCH_LIBRARIES, appId],
        exact: true,
      });
    }
  }, [appId, hasSketch, queryClient]);

  const appLibrariesById = useMemo(
    () =>
      (appLibraries || []).reduce((obj, { id, version }) => {
        return { ...obj, [id]: version };
      }, {} as Record<string, string>),
    [appLibraries],
  );

  const {
    mutate: mutateAddSketchLibrary,
    isPending: isAddingSketchLibrary,
    variables: addedLibrary,
  } = useMutation({
    mutationFn: async ({ id, version }: LibraryToAdd): Promise<void> => {
      assertNonNull(appId);
      await addAppSketchLibrary(appId, toLibraryRef(id, version));
    },
    onMutate: ({ id }: LibraryToAdd) => ({
      previousVersion: appLibrariesById[id],
    }),
    onSuccess: async (_data, { id, version: requestedVersion }, context) => {
      assertNonNull(appId);
      await queryClient.invalidateQueries({
        queryKey: [BoardScopedQuery.APP_SKETCH_LIBRARIES, appId],
      });
      const installedVersion = queryClient
        .getQueryData<AppSketchLibraries>([
          BoardScopedQuery.APP_SKETCH_LIBRARIES,
          appId,
        ])
        ?.find((library) => library.id === id)?.version;
      if (refetchSketchYaml) {
        try {
          await refetchSketchYaml();
        } catch (error) {
          // Sketch.yaml doesn't exist, that's okay for sketch-only apps
        }
      }
      onAddSuccess?.({
        name: libraries?.find((library) => library.id === id)?.name ?? id,
        version: installedVersion ?? requestedVersion,
        previousVersion: context?.previousVersion,
      });
    },
    onError: () => {
      onAddError?.();
    },
  });

  const addSketchLibrary = useCallback(
    (id: string, version?: string): void =>
      mutateAddSketchLibrary({ id, version }),
    [mutateAddSketchLibrary],
  );

  const [deletingLibraryId, setDeletingLibraryId] = useState<
    string | undefined
  >(undefined);

  const deleteSketchLibrary = useCallback(
    async (id: string, version: string): Promise<boolean> => {
      assertNonNull(appId);
      setDeletingLibraryId(id);
      try {
        await deleteAppSketchLibrary(appId, toLibraryRef(id, version));
        await queryClient.invalidateQueries({
          queryKey: [BoardScopedQuery.APP_SKETCH_LIBRARIES, appId],
        });
        if (refetchSketchYaml) {
          try {
            await refetchSketchYaml();
          } catch (error) {
            // Sketch.yaml doesn't exist, that's okay for sketch-only apps
          }
        }
        onDeleteSuccess?.({
          name: libraries?.find((library) => library.id === id)?.name ?? id,
          version,
        });
        return true;
      } catch {
        onDeleteError?.();
        return false;
      } finally {
        setDeletingLibraryId(undefined);
      }
    },
    [
      appId,
      libraries,
      onDeleteError,
      onDeleteSuccess,
      queryClient,
      refetchSketchYaml,
    ],
  );

  return {
    libraries,
    librarySearchIsLoading,
    librarySearchError,
    librarySearchErrorCount,
    retryLibrarySearch,
    searchSketchLibraries,
    hasMoreLibraries,
    fetchMoreLibraries,
    librarySearchIsFetchingMore: isFetchingNextPage,
    appLibraries,
    appLibrariesById,
    appLibrariesAreLoading,
    installingLibraryId: isAddingSketchLibrary ? addedLibrary?.id : undefined,
    addSketchLibrary,
    deletingLibraryId,
    deleteSketchLibrary,
  };
};
