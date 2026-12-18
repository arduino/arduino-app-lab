import { createContext, useContext } from 'react';

export interface EditorAppBrickState {
  isAdded: boolean;
  isPending: boolean;
  // Add is installing the Brick on the board first. isPending is true too.
  isDownloading?: boolean;
}

/**
 * The App the Brick detail is open in. The editor provides it, so the Brick
 * header can add the Brick to the App or remove it. The Bricks page provides
 * nothing and its header has no App actions.
 */
export interface EditorAppBrickActions {
  appName: string;
  isReadOnly: boolean;
  // The board is reachable and has no internet, so a Brick README cannot load.
  isBoardOffline?: boolean;
  // Checks the board's internet connection again and reloads the Brick details.
  retryBrickDetail?: () => void;
  // undefined: no App actions for this Brick (an App's custom Brick).
  getBrickState: (brickId: string) => EditorAppBrickState | undefined;
  addBrick: (brickId: string) => void;
  removeBrick: (brickId: string) => void;
}

export const EditorAppContext = createContext<
  EditorAppBrickActions | undefined
>(undefined);

export const useEditorAppContext = (): EditorAppBrickActions | undefined =>
  useContext(EditorAppContext);
