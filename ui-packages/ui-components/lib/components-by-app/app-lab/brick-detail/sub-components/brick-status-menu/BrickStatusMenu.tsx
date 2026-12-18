import { Checkmark } from '@cloud-editor-mono/images/assets/icons';
import { FC, Fragment, SVGProps } from 'react';

import { useI18n } from '../../../../../i18n/useI18n';
import { XXSmall } from '../../../../../typography';
import {
  ButtonAppearance,
  ButtonSize,
  ButtonVariant,
} from '../../../essential/button';
import {
  Menu,
  MenuButton,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from '../../../essential/menu';
import { messages } from '../../messages';
import styles from './brick-status-menu.module.scss';

export interface BrickStatusMenuItem {
  id: string;
  label: string;
  // The item stays disabled until a host passes this.
  onAction?: () => void;
  icon?: FC<SVGProps<SVGSVGElement>>;
  isDestructive?: boolean;
}

export interface BrickStatusMenuProps {
  status: string;
  // No items: the status shows without the "…" menu.
  menuItems?: BrickStatusMenuItem[];
}

export const BrickStatusMenu: React.FC<BrickStatusMenuProps> = ({
  status,
  menuItems = [],
}: BrickStatusMenuProps) => {
  const { formatMessage } = useI18n();

  return (
    <div className={styles['actions']}>
      <span className={styles['status']}>
        <Checkmark aria-hidden="true" className={styles['status-icon']} />
        <XXSmall semibold className={styles['status-label']}>
          {status}
        </XXSmall>
      </span>
      {menuItems.length > 0 && (
        <MenuTrigger placement="bottom end">
          <MenuButton
            label={formatMessage(messages.brickMenuLabel)}
            size={ButtonSize.XSmall}
            variant={ButtonVariant.Secondary}
            appearance={ButtonAppearance.LowContrast}
          />
          <Menu size="small">
            {menuItems.map((item, index) => (
              <Fragment key={item.id}>
                {/* The App Lab menus divide a destructive item from the ones above it. */}
                {item.isDestructive && index > 0 && <MenuSeparator />}
                <MenuItem
                  id={item.id}
                  icon={item.icon}
                  isDestructive={item.isDestructive}
                  isDisabled={!item.onAction}
                  onAction={item.onAction}
                >
                  {item.label}
                </MenuItem>
              </Fragment>
            ))}
          </Menu>
        </MenuTrigger>
      )}
    </div>
  );
};
