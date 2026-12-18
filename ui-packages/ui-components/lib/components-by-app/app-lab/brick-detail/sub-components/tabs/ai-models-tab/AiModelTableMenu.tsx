import { Bin, OpenInNewTab } from '@cloud-editor-mono/images/assets/icons';
import { Key, ReactElement } from 'react';

import { useI18n } from '../../../../../../i18n/useI18n';
import { messages as modelMessages } from '../../../../ai-model/messages';
import {
  Menu,
  MenuButton,
  MenuItem,
  MenuTrigger,
} from '../../../../essential/menu';
import { messages } from './messages';

interface AiModelTableMenuProps {
  modelName: string;
  canEdit: boolean;
  canUninstall: boolean;
  onEdit: () => void;
  onUninstall: () => void;
}

export function AiModelTableMenu({
  modelName,
  canEdit,
  canUninstall,
  onEdit,
  onUninstall,
}: AiModelTableMenuProps): ReactElement {
  const { formatMessage } = useI18n();
  const items = filterVisibleItems([
    {
      id: 'edit',
      isVisible: canEdit,
      label: formatMessage(modelMessages.aiModelEdit),
      icon: OpenInNewTab,
    },
    {
      id: 'uninstall',
      isVisible: canUninstall,
      label: formatMessage(messages.uninstall),
      icon: Bin,
      isDestructive: true,
    },
  ]);

  const handleAction = (action: Key): void => {
    if (action === 'edit') {
      onEdit();
      return;
    }

    onUninstall();
  };

  return (
    <MenuTrigger placement="bottom end">
      <MenuButton
        label={formatMessage(messages.options, { model: modelName })}
      />
      <Menu items={items} size="small" onAction={handleAction}>
        {(item): ReactElement => (
          <MenuItem
            id={item.id}
            icon={item.icon}
            isDestructive={item.isDestructive}
          >
            {item.label}
          </MenuItem>
        )}
      </Menu>
    </MenuTrigger>
  );
}

function filterVisibleItems<T extends { isVisible: boolean }>(items: T[]): T[] {
  return items.filter(({ isVisible }) => isVisible);
}
