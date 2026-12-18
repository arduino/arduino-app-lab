import { BrickDetails, BrickListItem } from '@cloud-editor-mono/infrastructure';

import { BrickIconProps } from '../../../brick-icon/BrickIcon.type';

export type BricksListItemAppearance = 'card' | 'flat';

export interface BricksListItemProps {
  variant?: 'default' | 'skeleton';
  // 'card' on the Bricks page; 'flat' in the editor, where rows have no fill and no gap
  appearance?: BricksListItemAppearance;
  // The editor hides it; only the Bricks page shows which bricks need an AI model
  showAiBadge?: boolean;
  showAuthorIcon?: boolean;
  size?: BrickIconProps['size'];
  brick?: BrickListItem;
  selectedBrick?: BrickDetails | null;
  expanded?: boolean;
  onClick?: (brick: BrickListItem) => void;
  onDoubleClick?: (brick: BrickListItem) => void;
  // Makes the row draggable.
  onDragStart?: (brick: BrickListItem) => void;
  onDragEnd?: () => void;
  classes?: {
    item?: string;
    itemSelected?: string;
    itemText?: string;
    itemTitle?: string;
    itemDescription?: string;
  };
}
