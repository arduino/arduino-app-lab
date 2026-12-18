import { useContext } from 'react';

import { queryClient } from '../../common/providers/data-fetching/QueryProvider';
import { BoardScopedQuery } from '../boardScopedQuery';
import { NetworkContext } from '../providers/network/networkContext';
import { useBoardLifecycleStore } from '../store/boardLifecycle';

const BRICK_DETAIL_QUERIES = [
  BoardScopedQuery.NETWORK_STATUS,
  BoardScopedQuery.GET_BRICK_DETAILS,
  BoardScopedQuery.GET_BRICK_EXAMPLES,
  BoardScopedQuery.GET_BRICK_API_DOCS,
  BoardScopedQuery.GET_BRICK_README,
  BoardScopedQuery.GET_BRICK_INSTANCE,
  BoardScopedQuery.GET_INSTALLED_MODELS,
  BoardScopedQuery.BRICK_RELEASES,
  BoardScopedQuery.APP_BRICK_VERSION,
  BoardScopedQuery.LIST_BRICKS,
];

// Reloads every query of the Brick detail: the poll alone would clear the
// offline state but keep the content fetched while the board was offline.
const retryBrickDetail = (): void => {
  BRICK_DETAIL_QUERIES.forEach((key) => {
    queryClient.invalidateQueries({ queryKey: [key] });
  });
};

export interface BrickDetailOffline {
  // The board is reachable and has no internet.
  boardOffline: boolean;
  retryBrickDetail: () => void;
}

export const useBrickDetailOffline = (): BrickDetailOffline => {
  const boardIsReachable = useBoardLifecycleStore(
    (state) => state.boardIsReachable,
  );
  const { isConnected, networkStatusChecked } = useContext(NetworkContext);
  // Reachable and checked: an unreachable board, or the first poll still
  // running, is not "offline".
  const boardOffline =
    boardIsReachable && !!networkStatusChecked && !isConnected;
  return { boardOffline, retryBrickDetail };
};
