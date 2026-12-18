import {
  Link,
  OpenInNewTab,
  PlusSmall,
} from '@cloud-editor-mono/images/assets/icons';
import { Key, ReactElement } from 'react';
import { Pressable } from 'react-aria-components';

import { useI18n } from '../../../../../../i18n/useI18n';
import {
  Button,
  ButtonSize,
  ButtonVariant,
} from '../../../../essential/button';
import { Menu, MenuItem, MenuTrigger } from '../../../../essential/menu';
import { messages as brickMessages } from '../../../messages';
import { messages } from './messages';

interface AddModelMenuProps {
  canImport: boolean;
  canTrain: boolean;
  onImport: () => void;
  onTrain: () => void;
}

export function AddModelMenu({
  canImport,
  canTrain,
  onImport,
  onTrain,
}: AddModelMenuProps): ReactElement | null {
  const { formatMessage } = useI18n();
  const label = formatMessage(messages.addModel);
  const hasActions = canImport || canTrain;
  if (!hasActions) {
    return null;
  }

  const handleAction = (action: Key): void => {
    if (action === 'import') {
      onImport();
      return;
    }
    onTrain();
  };

  return (
    <MenuTrigger placement="bottom end">
      <Pressable>
        <Button
          variant={ButtonVariant.Secondary}
          size={ButtonSize.XSmall}
          Icon={PlusSmall}
          iconPosition="left"
          aria-label={label}
        >
          {label}
        </Button>
      </Pressable>
      <Menu size="small" onAction={handleAction}>
        {canImport && (
          <MenuItem id="import" icon={Link}>
            {formatMessage(brickMessages.linkHuggingFaceButton)}
          </MenuItem>
        )}
        {canTrain && (
          <MenuItem id="train" icon={OpenInNewTab}>
            {formatMessage(brickMessages.trainNewModelButton)}
          </MenuItem>
        )}
      </Menu>
    </MenuTrigger>
  );
}
