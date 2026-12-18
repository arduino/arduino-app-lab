import { Bin } from '@cloud-editor-mono/images/assets/icons';
import {
  BRICK_INSTALLED,
  BRICK_NOT_INSTALLED,
  BrickDetails,
  isBuiltinBrick,
  isIndexBrick,
} from '@cloud-editor-mono/infrastructure';
import { useState } from 'react';

import { UninstallBrickDialog } from '../../../../../dialogs/app-lab/uninstall-brick-dialog/UninstallBrickDialog';
import { useI18n } from '../../../../../i18n/useI18n';
import { XSmall } from '../../../../../typography';
import { AiBadge } from '../../../ai-badge';
import BrickIcon from '../../../brick-icon/BrickIcon';
import {
  Badge,
  BadgeSize,
  BadgeStyle,
  BadgeVariant,
} from '../../../essential/badge';
import { Button, ButtonSize, ButtonVariant } from '../../../essential/button';
import { messages } from '../../messages';
import {
  BrickAppControls,
  BrickAppControlsProps,
} from '../brick-app-controls/BrickAppControls';
import { BrickConfigureButton } from '../brick-configure-button/BrickConfigureButton';
import { BrickMeta } from '../brick-meta/BrickMeta';
import { BrickStatusMenu } from '../brick-status-menu/BrickStatusMenu';
import styles from './brick-header.module.scss';
import { ThirdPartyInfo } from './ThirdPartyInfo';

export interface BrickHeaderProps {
  brick?: BrickDetails;
  // The latest version, also when the open App is pinned to an older one.
  version?: string;
  onConfigure?: () => void;
  showInstallStatus?: boolean;
  // Named in the Uninstall Brick dialog.
  boardName?: string;
  // Runs after the user confirms in the Uninstall Brick dialog.
  onUninstall?: () => Promise<void> | void;
  // Total size of the installed versions, formatted, for the Uninstall Brick dialog.
  uninstallSize?: string;
  // Installs the latest version of a Brick that is not on the board.
  onInstall?: () => void;
  isInstalling?: boolean;
  // The board has no internet, so the Brick cannot be downloaded.
  isInstallDisabled?: boolean;
  // Editor only: the Brick's state in the open App.
  appControls?: Omit<BrickAppControlsProps, 'brickName'>;
  // Opens the Repository link outside App Lab.
  onOpenLink?: (url: string) => void;
  // The author removed the Brick from GitHub: a Deprecated badge in place of
  // the third-party info button, and no Repository link.
  isDeprecated?: boolean;
}

// The CLI reports "installed" for every brick until it checks the board, so
// the label follows the field and needs no change once the value is real.
const isInstalled = (brick?: BrickDetails): boolean =>
  brick?.status === BRICK_INSTALLED;

const isNotInstalled = (brick?: BrickDetails): boolean =>
  brick?.status === BRICK_NOT_INSTALLED;

// A CLI before v0.15.0-rc.4 sends no `source`; there a Brick with no author is
// not known to be third-party.
const isThirdParty = (brick?: BrickDetails): boolean =>
  isIndexBrick(brick) && (!!brick?.source || !!brick?.author);

export const BrickHeader: React.FC<BrickHeaderProps> = ({
  brick,
  version,
  onConfigure,
  showInstallStatus = false,
  boardName,
  onUninstall,
  uninstallSize,
  onInstall,
  isInstalling = false,
  isInstallDisabled = false,
  appControls,
  onOpenLink,
  isDeprecated = false,
}: BrickHeaderProps) => {
  const { formatMessage } = useI18n();
  const [isUninstallDialogOpen, setIsUninstallDialogOpen] = useState(false);
  const hasAiModels = (brick?.compatible_models ?? []).length !== 0;
  const canConfigure =
    !!onConfigure && (brick?.config_variables ?? []).length > 0;
  const metaOpenLink = isDeprecated ? undefined : onOpenLink;
  const openUninstallDialog = onUninstall
    ? (): void => setIsUninstallDialogOpen(true)
    : undefined;
  const uninstallBrickName = brick?.name || brick?.id || '';
  const statusMenuItems = isBuiltinBrick(brick)
    ? []
    : [
        {
          id: 'uninstall-brick',
          label: formatMessage(messages.uninstallBrick),
          onAction: openUninstallDialog,
          icon: Bin,
          isDestructive: true,
        },
      ];

  return (
    <div className={styles['header']}>
      <BrickIcon category={brick?.category} />
      <div className={styles['identity']}>
        <div className={styles['title-row']}>
          <XSmall bold className={styles['title']}>
            {brick?.name}
          </XSmall>
          {isDeprecated ? (
            <Badge
              variant={BadgeVariant.Warning}
              style={BadgeStyle.Light}
              size={BadgeSize.Small}
              uppercase={false}
              classes={{ container: styles['deprecated-badge'] }}
            >
              {formatMessage(messages.deprecatedBadge)}
            </Badge>
          ) : (
            isThirdParty(brick) && <ThirdPartyInfo />
          )}
          {hasAiModels && <AiBadge />}
        </div>
        <BrickMeta brick={brick} version={version} onOpenLink={metaOpenLink} />
      </div>
      {showInstallStatus && isInstalled(brick) && (
        <BrickStatusMenu
          status={formatMessage(messages.installedStatus)}
          menuItems={statusMenuItems}
        />
      )}
      {showInstallStatus && isNotInstalled(brick) && onInstall && (
        <Button
          size={ButtonSize.XSmall}
          variant={ButtonVariant.Secondary}
          loading={isInstalling}
          disabled={isInstallDisabled}
          onClick={onInstall}
        >
          {formatMessage(
            isInstalling ? messages.installingBrick : messages.installBrick,
          )}
        </Button>
      )}
      {brick && onUninstall && (
        <UninstallBrickDialog
          open={isUninstallDialogOpen}
          onOpenChange={setIsUninstallDialogOpen}
          brickName={uninstallBrickName}
          boardName={boardName}
          isUsedByApps={(brick.used_by_apps ?? []).length > 0}
          size={uninstallSize}
          onConfirm={onUninstall}
        />
      )}
      {brick && appControls && (
        <BrickAppControls brickName={brick.name ?? ''} {...appControls} />
      )}
      {canConfigure && <BrickConfigureButton onConfigure={onConfigure} />}
    </div>
  );
};
