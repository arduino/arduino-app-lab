import { Download, Tools } from '@cloud-editor-mono/images/assets/icons';

import { useI18n } from '../../../../../i18n/useI18n';
import { XSmall, XXSmall } from '../../../../../typography';
import {
  Button,
  ButtonAppearance,
  ButtonSize,
  ButtonVariant,
} from '../../../essential/button';
import { messages } from '../../messages';
import styles from './brick-version-banner.module.scss';

// removed: the author removed the version from the index. It is still on the
// board, so the banner offers no Install.
export type BrickVersionBannerReason = 'not-installed' | 'removed';

export interface BrickVersionBannerProps {
  reason?: BrickVersionBannerReason;
  version: string;
  appName: string;
  boardName?: string;
  isInstalling: boolean;
  // The board is offline, so the version cannot be downloaded.
  isInstallDisabled?: boolean;
  onInstall: () => void;
  onUseOtherVersions: () => void;
}

// The editor: the version the App uses is not on the board, or its author
// removed it.
export const BrickVersionBanner: React.FC<BrickVersionBannerProps> = ({
  reason = 'not-installed',
  version,
  appName,
  boardName,
  isInstalling,
  isInstallDisabled = false,
  onInstall,
  onUseOtherVersions,
}: BrickVersionBannerProps) => {
  const { formatMessage } = useI18n();
  const isRemoved = reason === 'removed';

  const getTitle = (): string => {
    if (isRemoved) {
      return formatMessage(messages.versionRemovedByAuthor, { version });
    }
    if (boardName) {
      return formatMessage(messages.versionNotInstalled, {
        version,
        boardName,
      });
    }
    return formatMessage(messages.versionNotInstalledNoBoard, { version });
  };

  const description = isRemoved
    ? formatMessage(messages.versionRemovedDescription, { appName })
    : formatMessage(messages.versionNotInstalledDescription, { appName });

  return (
    <div role="status" className={styles['banner']}>
      <div className={styles['text']}>
        <div className={styles['title']}>
          <Tools aria-hidden="true" />
          <XSmall semibold>{getTitle()}</XSmall>
        </div>
        <XXSmall>{description}</XXSmall>
      </div>
      <div className={styles['actions']}>
        {!isRemoved && (
          <Button
            size={ButtonSize.XSmall}
            Icon={Download}
            loading={isInstalling}
            disabled={isInstallDisabled}
            onClick={onInstall}
          >
            {formatMessage(messages.versionNotInstalledInstall, { version })}
          </Button>
        )}
        <Button
          size={ButtonSize.XSmall}
          variant={ButtonVariant.Secondary}
          appearance={ButtonAppearance.LowContrast}
          onClick={onUseOtherVersions}
        >
          {formatMessage(messages.versionNotInstalledUseOther)}
        </Button>
      </div>
    </div>
  );
};
