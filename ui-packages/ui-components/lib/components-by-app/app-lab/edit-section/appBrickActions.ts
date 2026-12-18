import {
  AppBrickListItem,
  isLocalBrick,
} from '@cloud-editor-mono/infrastructure';

import {
  EditorAppBrickActions,
  EditorAppBrickState,
} from '../brick-detail/editorAppContext';
import { AppBrickActions } from './appLabEditSection.type';

interface ToEditorAppBrickActionsParams {
  appName: string | undefined;
  appBricks: AppBrickListItem[] | undefined;
  isReadOnly: boolean;
  pendingBrickIds: string[];
  downloadingBrickIds: string[];
  addBrick: AppBrickActions['addBrick'];
  openDeleteAppBrickDialog: AppBrickActions['openDeleteAppBrickDialog'];
  isBoardOffline?: boolean;
  retryBrickDetail?: () => void;
}

// Undefined until the App's Bricks load, so the Brick header cannot offer
// Add for a Brick the App already has.
export const toEditorAppBrickActions = ({
  appName,
  appBricks,
  isReadOnly,
  pendingBrickIds,
  downloadingBrickIds,
  addBrick,
  openDeleteAppBrickDialog,
  isBoardOffline,
  retryBrickDetail,
}: ToEditorAppBrickActionsParams): EditorAppBrickActions | undefined => {
  if (appName === undefined || !appBricks) {
    return undefined;
  }
  const findAppBrick = (brickId: string): AppBrickListItem | undefined =>
    appBricks.find((brick) => brick.id === brickId);
  return {
    appName,
    isReadOnly,
    isBoardOffline,
    retryBrickDetail,
    getBrickState: (brickId): EditorAppBrickState | undefined => {
      const appBrick = findAppBrick(brickId);
      if (isLocalBrick(appBrick)) {
        return undefined;
      }
      const isDownloading = downloadingBrickIds.includes(brickId);
      return {
        isAdded: !!appBrick,
        isPending: isDownloading || pendingBrickIds.includes(brickId),
        isDownloading,
      };
    },
    addBrick: (brickId): void => {
      void addBrick(brickId);
    },
    removeBrick: (brickId): void => {
      const appBrick = findAppBrick(brickId);
      if (appBrick) {
        openDeleteAppBrickDialog(appBrick);
      }
    },
  };
};
