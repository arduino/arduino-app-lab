import { AppDetailedInfo } from '@cloud-editor-mono/infrastructure';
import { ReactElement, useContext } from 'react';
import { Link, OverlayTriggerStateContext } from 'react-aria-components';

import { useI18n } from '../../../i18n/useI18n';
import { XXXSmall } from '../../../typography';
import styles from './app-title.module.scss';
import { appTitleMessages } from './messages';

type DefaultAppHintProps = {
  defaultApp?: AppDetailedInfo;
  openApp?: (app: AppDetailedInfo) => void;
};

export const DefaultAppHint = ({
  defaultApp,
  openApp,
}: DefaultAppHintProps): ReactElement => {
  const { formatMessage } = useI18n();
  const menuState = useContext(OverlayTriggerStateContext);
  const bold = (text: string): ReactElement => <b>{text}</b>;

  return (
    <XXXSmall className={styles['default-app-hint']}>
      {defaultApp
        ? formatMessage(appTitleMessages.overrideAsDefault, {
            appName: (
              <Link
                className={styles['default-app-name']}
                onPress={(): void => {
                  menuState?.close();
                  openApp?.(defaultApp);
                }}
              >
                {defaultApp.name}
              </Link>
            ),
            bold,
          })
        : formatMessage(appTitleMessages.setAsDefault, { bold })}
    </XXXSmall>
  );
};
