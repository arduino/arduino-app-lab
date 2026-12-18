import { BrickListItem } from '@cloud-editor-mono/infrastructure';
import {
  BrickDetailLogic,
  BrickDetailTabId,
  ListSearchBarProps,
} from '@cloud-editor-mono/ui-components/lib/components-by-app/app-lab';

export interface UseBrickListLogicParams {
  brickId?: string;
  tab?: BrickDetailTabId;
}

export interface UseBrickListLogic {
  bricks: BrickListItem[];
  // Searched and sorted; `bricks` stays the full list for the selection.
  visibleBricks: BrickListItem[];
  searchBarProps: ListSearchBarProps;
  searchQuery: string;
  isPending: boolean;
  selectedBrick: BrickListItem | null;
  brickDetailLogic: BrickDetailLogic;
  setSelectedBrick: (brick: BrickListItem | null) => void;
  selectedTab?: BrickDetailTabId;
  setSelectedTab: (tab: BrickDetailTabId) => void;
  // Undefined while the board is unreachable or the name has not loaded.
  boardName?: string;
  // The board is reachable and has no internet.
  boardOffline: boolean;
  retryBrickDetail: () => void;
}
