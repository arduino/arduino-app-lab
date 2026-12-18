import {
  Brick,
  TechnologyWifiCrossed,
  TravelWorldCrossed,
} from '@cloud-editor-mono/images/assets/icons';
import { FC, SVGProps } from 'react';
import { MessageDescriptor } from 'react-intl';

import { useI18n } from '../../../../../i18n/useI18n';
import { XXSmall } from '../../../../../typography';
import { Button, ButtonSize, ButtonVariant } from '../../../essential/button';
import { messages } from '../../messages';
import styles from './brick-readme-unavailable.module.scss';

// offline: the board has no internet. computerOffline: the computer has no
// internet, so App Lab cannot download the README. removed: the author removed
// the Brick from GitHub. apiError: the README download answered with an error.
export type BrickReadmeUnavailableReason =
  | 'offline'
  | 'computerOffline'
  | 'removed'
  | 'apiError';

export interface BrickReadmeUnavailableProps {
  reason: BrickReadmeUnavailableReason;
  // offline, computerOffline and apiError only: no handler, no Try again.
  onTryAgain?: () => void;
}

type Content = {
  Icon: FC<SVGProps<SVGSVGElement>>;
  iconClassName?: string;
  title: MessageDescriptor;
  description: MessageDescriptor;
  canRetry: boolean;
};

const content: Record<BrickReadmeUnavailableReason, Content> = {
  offline: {
    Icon: TechnologyWifiCrossed,
    title: messages.boardOfflineTitle,
    description: messages.boardOfflineDescription,
    canRetry: true,
  },
  computerOffline: {
    Icon: TechnologyWifiCrossed,
    title: messages.computerOfflineTitle,
    description: messages.computerOfflineDescription,
    canRetry: true,
  },
  removed: {
    Icon: TravelWorldCrossed,
    title: messages.readmeNotAvailableTitle,
    description: messages.readmeNotAvailableDescription,
    canRetry: false,
  },
  apiError: {
    Icon: Brick,
    iconClassName: styles['brick-icon'],
    title: messages.brickLoadErrorTitle,
    description: messages.brickLoadErrorDescription,
    canRetry: true,
  },
};

export const BrickReadmeUnavailable: React.FC<BrickReadmeUnavailableProps> = ({
  reason,
  onTryAgain,
}: BrickReadmeUnavailableProps) => {
  const { formatMessage } = useI18n();
  const { Icon, iconClassName, title, description, canRetry } = content[reason];

  return (
    <div className={styles['empty-state']}>
      <div className={styles['icon']}>
        <Icon aria-hidden="true" className={iconClassName} />
      </div>
      <div className={styles['text']}>
        <XXSmall bold className={styles['title']}>
          {formatMessage(title)}
        </XXSmall>
        <XXSmall className={styles['description']}>
          {formatMessage(description)}
        </XXSmall>
      </div>
      {canRetry && onTryAgain && (
        <Button
          size={ButtonSize.XSmall}
          variant={ButtonVariant.Secondary}
          onClick={onTryAgain}
        >
          {formatMessage(messages.boardOfflineTryAgain)}
        </Button>
      )}
    </div>
  );
};
