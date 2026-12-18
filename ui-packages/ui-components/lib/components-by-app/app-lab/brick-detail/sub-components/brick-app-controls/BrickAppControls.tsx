import { Bin, TechnologyBranch } from '@cloud-editor-mono/images/assets/icons';

import { useI18n } from '../../../../../i18n/useI18n';
import { Button, ButtonSize, ButtonVariant } from '../../../essential/button';
import { messages } from '../../messages';
import { BrickStatusMenuItem } from '../brick-status-menu/BrickStatusMenu';
import { BrickStatusMenu } from '../brick-status-menu/BrickStatusMenu';

export interface BrickAppControlsProps {
  brickName: string;
  appName: string;
  isAdded: boolean;
  isPending: boolean;
  // Add is installing the Brick on the board before it adds it.
  isDownloading?: boolean;
  isReadOnly: boolean;
  // The board is offline: Add shows disabled.
  isAddDisabled?: boolean;
  onAdd: () => void;
  onRemove: () => void;
  // Opens the Versions tab. Missing: no "Review versions" item.
  onReviewVersions?: () => void;
}

export const BrickAppControls: React.FC<BrickAppControlsProps> = ({
  brickName,
  appName,
  isAdded,
  isPending,
  isDownloading = false,
  isReadOnly,
  isAddDisabled = false,
  onAdd,
  onRemove,
  onReviewVersions,
}: BrickAppControlsProps) => {
  const { formatMessage } = useI18n();

  if (isAdded) {
    const menuItems: BrickStatusMenuItem[] = [];
    if (onReviewVersions) {
      menuItems.push({
        id: 'review-versions',
        label: formatMessage(messages.reviewVersions),
        onAction: onReviewVersions,
        icon: TechnologyBranch,
      });
    }
    if (!isReadOnly) {
      menuItems.push({
        id: 'remove-from-app',
        label: formatMessage(messages.removeFromApp, { appName }),
        onAction: onRemove,
        icon: Bin,
        isDestructive: true,
      });
    }
    return (
      <BrickStatusMenu
        status={formatMessage(messages.addedStatus)}
        menuItems={menuItems}
      />
    );
  }
  if (isReadOnly) {
    return null;
  }
  let addLabel = messages.addToApp;
  if (isDownloading) {
    addLabel = messages.downloadingToApp;
  } else if (isPending) {
    addLabel = messages.addingToApp;
  }
  return (
    <Button
      size={ButtonSize.XSmall}
      variant={ButtonVariant.Secondary}
      loading={isPending}
      disabled={isAddDisabled}
      aria-label={formatMessage(messages.addToAppLabel, { brickName, appName })}
      onClick={onAdd}
    >
      {formatMessage(addLabel)}
    </Button>
  );
};
