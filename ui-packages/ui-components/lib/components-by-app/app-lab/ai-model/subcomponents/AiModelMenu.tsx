import {
  Bin,
  Checkmark,
  OpenInNewTab,
} from '@cloud-editor-mono/images/assets/icons';

import { useI18n } from '../../../../i18n/useI18n';
import {
  ButtonAppearance,
  ButtonSize,
  ButtonVariant,
} from '../../essential/button';
import { Menu, MenuButton, MenuItem, MenuTrigger } from '../../essential/menu';
import styles from '../ai-model.module.scss';
import { AiModelImpulse, AiModelProps } from '../AiModel.type';
import { canUninstallModel } from '../helpers';
import { messages } from '../messages';

export interface AiModelMenuProps {
  model: AiModelProps['model'];
  isEdgeImpulse: boolean;
  selectedImpulse?: AiModelImpulse;
  openModelPage?: AiModelProps['openModelPage'];
  removeModel?: AiModelProps['removeModel'];
  forceRemove?: boolean;
  openForceRemoveDialog: () => void;
}

export const AiModelMenu: React.FC<AiModelMenuProps> = ({
  model,
  isEdgeImpulse,
  selectedImpulse,
  openModelPage,
  removeModel,
  forceRemove,
  openForceRemoveDialog,
}: AiModelMenuProps) => {
  const { formatMessage } = useI18n();

  const canUninstall = isEdgeImpulse
    ? !!selectedImpulse?.isInstalled
    : canUninstallModel(model);
  if (!isEdgeImpulse && !canUninstall) return null;

  const uninstall = (): void => {
    if (forceRemove) {
      openForceRemoveDialog();
    } else {
      removeModel?.(
        isEdgeImpulse ? selectedImpulse?.installedModelId ?? '' : model.id,
      );
    }
  };

  return (
    <div className={styles['ai-model-actions']}>
      <MenuTrigger placement="bottom end">
        <MenuButton
          label={formatMessage(messages.aiModelMenuLabel)}
          size={ButtonSize.Small}
          variant={ButtonVariant.Secondary}
          appearance={ButtonAppearance.LowContrast}
        />
        <Menu size="small">
          {isEdgeImpulse && (
            <MenuItem
              id="edit-model"
              icon={OpenInNewTab}
              onAction={(): void =>
                openModelPage?.(model.id, selectedImpulse?.id)
              }
            >
              {formatMessage(messages.aiModelEdit)}
            </MenuItem>
          )}
          {canUninstall && (
            <MenuItem
              id="remove-model"
              icon={Bin}
              isDestructive
              onAction={uninstall}
            >
              {formatMessage(messages.aiModelUninstall)}
            </MenuItem>
          )}
        </Menu>
      </MenuTrigger>
      {!isEdgeImpulse && (
        <span className={styles['ai-model-installed']}>
          <Checkmark /> {formatMessage(messages.aiModelInstalled)}
        </span>
      )}
    </div>
  );
};
