import {
  getBricks,
  isBrickVersionsAvailable,
} from '@cloud-editor-mono/domain/src/services/services-by-app/app-lab';
import { BrickListItem } from '@cloud-editor-mono/infrastructure';
import {
  BrickDetailTabId,
  sortByName,
} from '@cloud-editor-mono/ui-components/lib/components-by-app/app-lab';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { BoardScopedQuery } from '../../boardScopedQuery';
import { makeAppBrickDetailLogic } from '../../hooks/useBrickDetail';
import { useBrickDetailOffline } from '../../hooks/useBrickDetailOffline';
import {
  useBrickListSearch,
  useBrickSourceFilterGroup,
  useBrickStatusFilterGroup,
} from '../../hooks/useBrickListSearch';
import { BoardConfigurationContext } from '../../providers/board-configuration/boardConfigurationContext';
import { UseBrickListLogic, UseBrickListLogicParams } from './brickList.type';

// The `brickId` search param is the source of truth, so navigating to the page
// (e.g. from a footer notification) selects the requested Brick even when
// another one is selected. When a search or filter hides that Brick, the
// first visible one is shown, so the detail always matches a row in the list.
// With no match the requested Brick stays, because the detail panel has no
// empty state. Without a request the default is the first Brick A–Z.
export const pickSelectedBrick = (
  bricks: BrickListItem[],
  visibleBricks: BrickListItem[],
  brickId: string | undefined,
): BrickListItem | null => {
  if (bricks.length === 0) {
    return null;
  }

  const matchingBrick = brickId
    ? bricks.find((brick) => brick.id === brickId)
    : undefined;
  const requestedBrick = matchingBrick ?? sortByName(bricks, 'asc')[0];

  if (visibleBricks.length === 0) {
    return requestedBrick;
  }

  const isRequestedVisible = visibleBricks.some(
    (brick) => brick.id === requestedBrick.id,
  );
  if (isRequestedVisible) {
    return requestedBrick;
  }

  return visibleBricks[0];
};

export const useBrickListLogic = function (
  params: UseBrickListLogicParams = {},
): UseBrickListLogic {
  const { brickId, tab } = params;

  const navigate = useNavigate();
  const { boardName } = useContext(BoardConfigurationContext);
  const [selectedTab, setSelectedTab] = useState<BrickDetailTabId | undefined>(
    tab,
  );

  const { data: bricks, isLoading: bricksAreLoading } = useQuery({
    queryKey: [BoardScopedQuery.LIST_BRICKS],
    queryFn: () => getBricks(),
  });

  // Manual selection updates the search param so it stays the source of truth.
  const setSelectedBrick = useCallback(
    (brick: BrickListItem | null): void => {
      navigate({
        to: '/bricks',
        search: (prev) => ({ ...prev, brickId: brick?.id }),
      });
    },
    [navigate],
  );

  // Honour the tab requested via the search params whenever it changes.
  useEffect(() => {
    if (tab) {
      setSelectedTab(tab);
    }
  }, [tab]);

  const brickDetailLogic = useMemo(() => makeAppBrickDetailLogic(), []);
  const { boardOffline, retryBrickDetail } = useBrickDetailOffline();

  // Status needs the versions API: every brick endpoint returns "installed",
  // so without it the group would give all or nothing.
  const sourceFilterGroup = useBrickSourceFilterGroup();
  const statusFilterGroup = useBrickStatusFilterGroup();
  const hasStatus = isBrickVersionsAvailable();
  const filterGroups = useMemo(
    () =>
      hasStatus ? [sourceFilterGroup, statusFilterGroup] : [sourceFilterGroup],
    [hasStatus, sourceFilterGroup, statusFilterGroup],
  );
  const allBricks = useMemo(() => bricks ?? [], [bricks]);
  const { searchBarProps, query, visible, sortOrder } = useBrickListSearch(
    allBricks,
    { filterGroups },
  );
  const visibleBricks = useMemo(
    () => sortByName(visible, sortOrder),
    [visible, sortOrder],
  );
  const selectedBrick = useMemo(
    () => pickSelectedBrick(allBricks, visibleBricks, brickId),
    [allBricks, visibleBricks, brickId],
  );

  return {
    bricks: allBricks,
    visibleBricks,
    searchBarProps,
    searchQuery: query,
    isPending: bricksAreLoading,
    selectedBrick,
    brickDetailLogic,
    setSelectedBrick,
    selectedTab,
    setSelectedTab,
    boardName,
    boardOffline,
    retryBrickDetail,
  };
};
