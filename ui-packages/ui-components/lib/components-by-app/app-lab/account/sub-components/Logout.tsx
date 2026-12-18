import { ArduinoUser } from '@bcmi-labs/art-auth';
import { OpenInNewTab } from '@cloud-editor-mono/images/assets/icons';
import { useState } from 'react';

import { useI18n } from '../../../../i18n/useI18n';
import { Small, XXSmall } from '../../../../typography';
import { ButtonSize } from '../../essential/button';
import { Menu, MenuButton, MenuItem, MenuTrigger } from '../../essential/menu';
import styles from '../account.module.scss';
import { messages } from '../messages';

interface LogoutProps {
  user?: ArduinoUser | null;
  logout: () => void;
}

const Logout: React.FC<LogoutProps> = (props: LogoutProps) => {
  const { user, logout } = props;

  const { formatMessage } = useI18n();
  // Remembers the URL that failed, so a different picture is still shown.
  const [failedPicture, setFailedPicture] = useState<string>();
  const picture = user?.picture;
  const fullName =
    [user?.given_name, user?.family_name].filter(Boolean).join(' ') ||
    user?.name;

  return (
    <div className={styles['logout-container']}>
      <div className={styles['logout-content']}>
        {picture && picture !== failedPicture && (
          <img
            className={styles['user-picture']}
            src={picture}
            alt={user.name || 'User'}
            // Google rejects picture requests that send a Referer (HTTP 429).
            referrerPolicy="no-referrer"
            onError={(): void => setFailedPicture(picture)}
          />
        )}
        <div className={styles['user-details']}>
          <Small bold>{formatMessage(messages.personalInfo)}</Small>
          <div className={styles['user-info']}>
            <XXSmall>{formatMessage(messages.fullNameLabel)}</XXSmall>
            <Small className={styles['user-name']}>{fullName}</Small>
          </div>
          <div className={styles['user-info']}>
            <XXSmall>{formatMessage(messages.emailLabel)}</XXSmall>
            <Small className={styles['user-email']}>{user?.email}</Small>
          </div>
          <div className={styles['user-info']}>
            <XXSmall>{formatMessage(messages.usernameLabel)}</XXSmall>
            <Small className={styles['user-username']}>
              {user?.preferred_username || user?.nickname}
            </Small>
          </div>
        </div>
        <MenuTrigger>
          <MenuButton
            label={formatMessage(messages.logoutLabel)}
            size={ButtonSize.Large}
            classes={{ button: styles['logout-menu-button'] }}
          />
          <Menu
            onAction={(key): void => {
              if (key === 'logout') logout();
            }}
          >
            <MenuItem id="logout" icon={OpenInNewTab} isDestructive>
              {formatMessage(messages.logoutLabel)}
            </MenuItem>
          </Menu>
        </MenuTrigger>
      </div>
    </div>
  );
};

export default Logout;
