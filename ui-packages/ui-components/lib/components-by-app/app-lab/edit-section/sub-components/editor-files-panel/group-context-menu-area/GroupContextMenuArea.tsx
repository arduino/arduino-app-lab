import { ReactElement, ReactNode } from 'react';

import {
  ContextMenuArea,
  Menu,
  MenuItem,
  MenuTrigger,
} from '../../../../essential/menu';

export type GroupContextMenuAction = {
  id: string;
  label: string;
  onAction: () => void;
};

type GroupContextMenuAreaProps = {
  label: string;
  actions: GroupContextMenuAction[];
  children: ReactNode;
};

const GroupContextMenuArea = ({
  label,
  actions,
  children,
}: GroupContextMenuAreaProps): ReactElement => {
  if (actions.length === 0) {
    return (
      <div onContextMenu={(e): void => e.preventDefault()}>{children}</div>
    );
  }

  return (
    <MenuTrigger trigger="contextMenu">
      <ContextMenuArea aria-label={label}>{children}</ContextMenuArea>
      <Menu size="small" items={actions}>
        {(action): ReactElement => (
          <MenuItem id={action.id} onAction={action.onAction}>
            {action.label}
          </MenuItem>
        )}
      </Menu>
    </MenuTrigger>
  );
};

export { GroupContextMenuArea };
