import { AppBrickListItem } from '@cloud-editor-mono/infrastructure';

export interface BrickItemProps {
  brick: AppBrickListItem;
  // Shown after the name. App Bricks carry no version, so the catalogue gives it.
  version?: string;
  // The version the App uses is not on the board: the row turns orange with this tooltip.
  versionWarning?: string;
  selected?: boolean;
  onClick?: () => void;
  onDoubleClick?: () => void;
  onDelete?: () => void;
  onRename?: () => void;
  onDragStart?: (brick: AppBrickListItem) => void;
  onDragEnd?: () => void;
}
