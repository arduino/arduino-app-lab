import {
  IconNavigationMenuMoreHorizontal,
  IconOperationDeleteNormal,
  IconOperationEditPenNormal,
  IconOperationPinNormal,
} from '@cloud-editor-mono/images/assets/icons';
import {
  ButtonSize,
  Menu,
  MenuButton,
  MenuItem,
  MenuTrigger,
  useI18n,
} from '@cloud-editor-mono/ui-components/lib/components-by-app/app-lab';
import { ReactElement } from 'react';

import { messages } from '../../messages';

export interface SessionActionsMenuProps {
  pinned?: boolean;
  onRename: VoidFunction;
  onPin: VoidFunction;
  onDelete: VoidFunction;
}

export const SessionActionsMenu = ({
  pinned,
  onRename,
  onPin,
  onDelete,
}: SessionActionsMenuProps): ReactElement => {
  const { formatMessage } = useI18n();

  return (
    <MenuTrigger placement="bottom end">
      <MenuButton
        Icon={IconNavigationMenuMoreHorizontal}
        label={formatMessage(messages.sessionActionsTooltip)}
        size={ButtonSize.XXSmall}
      />
      <Menu size="small">
        <MenuItem
          id="rename"
          icon={IconOperationEditPenNormal}
          onAction={onRename}
        >
          {formatMessage(messages.sessionsRename)}
        </MenuItem>
        <MenuItem id="pin" icon={IconOperationPinNormal} onAction={onPin}>
          {formatMessage(
            pinned ? messages.sessionsUnpin : messages.sessionsPin,
          )}
        </MenuItem>
        <MenuItem
          id="delete"
          icon={IconOperationDeleteNormal}
          isDestructive
          onAction={onDelete}
        >
          {formatMessage(messages.sessionsDelete)}
        </MenuItem>
      </Menu>
    </MenuTrigger>
  );
};
