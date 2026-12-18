import {
  Plus,
  PlusSmall,
  UploadLight,
} from '@cloud-editor-mono/images/assets/icons';
import { ReactElement } from 'react';
import { Pressable } from 'react-aria-components';

import { useI18n } from '../../../i18n/useI18n';
import {
  Button,
  ButtonAppearance,
  ButtonSize,
  ButtonVariant,
} from '../essential/button';
import { Menu, MenuButton, MenuItem, MenuTrigger } from '../essential/menu';
import styles from './app-actions-menu.module.scss';
import { messages } from './messages';

export interface AppActionsMenuProps {
  onCreateApp: () => void;
  onImportApp: () => void;
  label: string;
  variant?: 'icon' | 'button';
}

// Shared Create New App / Import App menu, used by both the app list top bar
// and the nav sidebar's Apps "+", so the two entry points stay identical.
export const AppActionsMenu = ({
  onCreateApp,
  onImportApp,
  label,
  variant = 'icon',
}: AppActionsMenuProps): ReactElement => {
  const { formatMessage } = useI18n();

  return (
    <MenuTrigger
      placement={variant === 'button' ? 'bottom end' : undefined}
      popoverClassName={styles['popover']}
    >
      {variant === 'button' ? (
        <Pressable>
          <Button
            variant={ButtonVariant.Primary}
            size={ButtonSize.XSmall}
            Icon={Plus}
            iconPosition="left"
          >
            {label}
          </Button>
        </Pressable>
      ) : (
        <MenuButton
          Icon={PlusSmall}
          label={label}
          size={ButtonSize.XXSmall}
          variant={ButtonVariant.Secondary}
          appearance={ButtonAppearance.LowContrast}
        />
      )}
      <Menu size="small">
        <MenuItem id="create-app" icon={Plus} onAction={onCreateApp}>
          {formatMessage(messages.createNewApp)}
        </MenuItem>
        <MenuItem id="import-app" icon={UploadLight} onAction={onImportApp}>
          {formatMessage(messages.importApp)}
        </MenuItem>
      </Menu>
    </MenuTrigger>
  );
};
