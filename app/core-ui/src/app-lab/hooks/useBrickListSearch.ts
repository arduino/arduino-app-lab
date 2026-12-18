import {
  getBricks,
  isBrickVersionsAvailable,
} from '@cloud-editor-mono/domain/src/services/services-by-app/app-lab';
import {
  AppBrickListItem,
  BRICK_INSTALLED,
  BRICK_NOT_INSTALLED,
  BrickListItem,
  BrickSource,
  isBuiltinBrick,
} from '@cloud-editor-mono/infrastructure';
import {
  applyListSearch,
  ListFilterGroup,
  ListSearchBarProps,
  ListSortOrder,
  sortByName,
  useI18n,
} from '@cloud-editor-mono/ui-components/lib/components-by-app/app-lab';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { BoardScopedQuery } from '../boardScopedQuery';
import { mergeAppBricks } from '../utils/bricks';
import { messages } from './messages';
import { useListSearch } from './useListSearch';

type SearchableBrick = {
  id?: string;
  name?: string;
  description?: string;
  author?: string;
  source?: BrickSource;
  status?: string;
};

export const BRICK_SOURCE_GROUP = 'source';
export const BRICK_SOURCE_ARDUINO = 'arduino';
export const BRICK_SOURCE_COMMUNITY = 'community';
export const BRICK_STATUS_GROUP = 'status';
export const BRICK_STATUS_INSTALLED = BRICK_INSTALLED;
export const BRICK_STATUS_NOT_INSTALLED = BRICK_NOT_INSTALLED;

const getBrickText = (brick: SearchableBrick): (string | undefined)[] => [
  brick.name,
  brick.description,
  brick.author,
];

const matchBrickFilter = (
  brick: SearchableBrick,
  groupId: string,
  optionId: string,
): boolean => {
  if (groupId === BRICK_STATUS_GROUP) {
    return brick.status === optionId;
  }
  if (groupId !== BRICK_SOURCE_GROUP) {
    return false;
  }
  const isArduino = isBuiltinBrick(brick);
  return optionId === BRICK_SOURCE_ARDUINO ? isArduino : !isArduino;
};

export const useBrickSourceFilterGroup = (): ListFilterGroup => {
  const { formatMessage } = useI18n();
  return useMemo(
    () => ({
      id: BRICK_SOURCE_GROUP,
      label: formatMessage(messages.brickSource),
      options: [
        {
          id: BRICK_SOURCE_ARDUINO,
          label: formatMessage(messages.brickSourceArduino),
        },
        {
          id: BRICK_SOURCE_COMMUNITY,
          label: formatMessage(messages.brickSourceCommunity),
        },
      ],
    }),
    [formatMessage],
  );
};

export const useBrickStatusFilterGroup = (): ListFilterGroup => {
  const { formatMessage } = useI18n();
  return useMemo(
    () => ({
      id: BRICK_STATUS_GROUP,
      label: formatMessage(messages.brickStatus),
      options: [
        {
          id: BRICK_STATUS_INSTALLED,
          label: formatMessage(messages.brickStatusInstalled),
        },
        {
          id: BRICK_STATUS_NOT_INSTALLED,
          label: formatMessage(messages.brickStatusNotInstalled),
        },
      ],
    }),
    [formatMessage],
  );
};

type UseBrickListSearchOptions = {
  // No groups: no filter button.
  filterGroups?: ListFilterGroup[];
  // The ids GET /v1/bricks lists. The CLI cannot search the other Bricks
  // (an App's own Bricks), so they are searched locally. Without it every
  // Brick is in the list.
  catalogueIds?: Set<string>;
};

// The ids of the Bricks the CLI matches, or undefined when the search runs
// locally: no query, a CLI before v0.15.0-rc.2 (it ignores `query`), or a
// failed request. While a new query loads, the previous result stays.
const toIds = (list: { id?: string }[] | undefined): Set<string> =>
  new Set(
    (list ?? []).map((brick) => brick.id).filter((id): id is string => !!id),
  );

const useRemoteBrickMatches = (query: string): Set<string> | undefined => {
  const trimmedQuery = query.trim();
  const isRemote = trimmedQuery !== '' && isBrickVersionsAvailable();
  const { data, isError } = useQuery({
    queryKey: [BoardScopedQuery.LIST_BRICKS, 'search', trimmedQuery],
    queryFn: () => getBricks({ query: trimmedQuery }),
    enabled: isRemote,
    placeholderData: keepPreviousData,
  });
  return useMemo(() => {
    if (!isRemote || isError || !data) {
      return undefined;
    }
    return toIds(data);
  }, [isRemote, isError, data]);
};

type UseBrickListSearch<T> = {
  searchBarProps: ListSearchBarProps;
  query: string;
  // Searched and filtered, in the input order. Sorting is the caller's job.
  visible: T[];
  sortOrder: ListSortOrder;
};

export const useBrickListSearch = <T extends SearchableBrick>(
  bricks: T[],
  { filterGroups, catalogueIds }: UseBrickListSearchOptions = {},
): UseBrickListSearch<T> => {
  const { formatMessage } = useI18n();
  const { query, filters, sortOrder, searchBarProps } = useListSearch({
    placeholder: formatMessage(messages.brickSearchPlaceholder),
    filterGroups,
  });

  const remoteMatches = useRemoteBrickMatches(query);

  const visible = useMemo(() => {
    const filterOptions = {
      filters,
      getText: getBrickText,
      matchFilter: matchBrickFilter,
    };
    if (!remoteMatches) {
      return applyListSearch(bricks, { ...filterOptions, query });
    }
    const isInCatalogue = (brick: T): boolean =>
      !catalogueIds || catalogueIds.has(brick.id ?? '');
    const localMatches = new Set(
      applyListSearch(
        bricks.filter((brick) => !isInCatalogue(brick)),
        { query, getText: getBrickText },
      ),
    );
    const matched = bricks.filter((brick) => {
      if (isInCatalogue(brick)) {
        return remoteMatches.has(brick.id ?? '');
      }
      return localMatches.has(brick);
    });
    return applyListSearch(matched, { ...filterOptions, query: '' });
  }, [bricks, query, filters, remoteMatches, catalogueIds]);

  return {
    searchBarProps,
    query,
    visible,
    sortOrder,
  };
};

type UseEditorBrickListSearch = {
  searchBarProps: ListSearchBarProps;
  query: string;
  added: BrickListItem[];
  available: BrickListItem[];
};

export const useEditorBrickListSearch = (
  bricks: BrickListItem[] | undefined,
  appBricks: AppBrickListItem[] | undefined,
): UseEditorBrickListSearch => {
  const addedIds = useMemo(
    () => new Set(appBricks?.map((brick) => brick.id)),
    [appBricks],
  );
  const allBricks = useMemo(
    () => mergeAppBricks(appBricks, bricks),
    [appBricks, bricks],
  );
  const catalogueIds = useMemo(() => toIds(bricks), [bricks]);
  const sourceGroup = useBrickSourceFilterGroup();
  const filterGroups = useMemo(() => [sourceGroup], [sourceGroup]);
  const { searchBarProps, query, visible, sortOrder } = useBrickListSearch(
    allBricks,
    { filterGroups, catalogueIds },
  );
  const added = useMemo(
    () =>
      sortByName(
        visible.filter((brick) => addedIds.has(brick.id)),
        sortOrder,
      ),
    [visible, addedIds, sortOrder],
  );
  const available = useMemo(
    () =>
      sortByName(
        visible.filter((brick) => !addedIds.has(brick.id)),
        sortOrder,
      ),
    [visible, addedIds, sortOrder],
  );

  return { searchBarProps, query, added, available };
};
