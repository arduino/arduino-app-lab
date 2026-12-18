import {
  Download,
  IconStatusAttentionErrorOutlineFilled,
  Reload,
  Warning,
} from '@cloud-editor-mono/images/assets/icons';
import { ReactElement } from 'react';

import { AiModelUninstallDialog } from '../../../../../../dialogs/app-lab/ai-model-uninstall-dialog/AiModelUninstallDialog';
import { useI18n } from '../../../../../../i18n/useI18n';
import { messages as modelMessages } from '../../../../ai-model/messages';
import {
  Button,
  ButtonSize,
  ButtonVariant,
} from '../../../../essential/button';
import { IconButton } from '../../../../essential/icon-button';
import { useTooltip } from '../../../../essential/tooltip';
import styles from './ai-models-table.module.scss';
import { AiModelTableImpulseSelect } from './AiModelTableImpulseSelect';
import { AiModelTableMenu } from './AiModelTableMenu';
import { AiModelTableProgress } from './AiModelTableProgress';
import { messages } from './messages';
import type {
  AiModelTableActionsProps,
  useAiModelTableActions,
} from './useAiModelTableActions';

export function AiModelTableActions(
  props: AiModelTableActionsProps & {
    actionsState: ReturnType<typeof useAiModelTableActions>;
  },
): ReactElement | null {
  const {
    model,
    modelState,
    selectedImpulse,
    impulses,
    modelDownloadInfo,
    diskUsageWarning,
    isReadOnlyApp,
    removeModel,
  } = props;
  const { isEdgeImpulse } = modelState;
  const { formatMessage } = useI18n();
  const {
    showActions,
    showMenu,
    showImpulseSelect,
    showMissingModelWarning,
    showMissingImpulse,
    showStorageWarning,
    canDownload,
    isInsufficientSpace,
    canUninstall,
    isBusy,
    isDownloading,
    isUninstalling,
    isUpdating,
    isRemovalDialogOpen,
    onRemovalDialogOpenChange,
    handleImpulseChange,
    handleDownload,
    handleCancelDownload,
    handleEdit,
    handleUninstall,
  } = props.actionsState;

  if (!showActions) {
    return null;
  }

  const downloadMessage = isUpdating ? messages.update : messages.download;
  const downloadLabel = isUpdating
    ? messages.updateLabel
    : modelMessages.aiModelDownloadLabel;
  const DownloadIcon = isUpdating ? Reload : Download;
  const downloadButtonLabel = formatMessage(downloadMessage, {
    model: model.name,
  });
  const showIconDownload = canDownload && showImpulseSelect;
  const showTextDownload = canDownload && !showImpulseSelect;
  const storageMessage = isInsufficientSpace
    ? messages.insufficientSpace
    : messages.lowSpace;
  const storageLabel = diskUsageWarning
    ? formatMessage(storageMessage, { available: diskUsageWarning.available })
    : '';

  return (
    <div className={styles['actions']}>
      {isRemovalDialogOpen && (
        <AiModelUninstallDialog
          open
          isEdgeImpulse={isEdgeImpulse}
          modelId={model.id}
          selectedImpulse={selectedImpulse}
          onOpenChange={onRemovalDialogOpenChange}
          removeModel={removeModel}
        />
      )}
      {isBusy && (
        <AiModelTableProgress
          modelName={model.name}
          isUninstalling={isUninstalling}
          isDownloading={isDownloading}
          percentage={modelDownloadInfo?.percentage}
          onCancelDownload={handleCancelDownload}
        />
      )}
      {!isBusy && (
        <>
          {showMissingModelWarning && (
            <ModelAlert
              label={formatMessage(
                isReadOnlyApp
                  ? messages.modelNotInstalled
                  : messages.modelNotInstalledInApp,
              )}
            />
          )}
          {showMissingImpulse && (
            <>
              <ModelAlert label={formatMessage(messages.missingImpulse)} />
              <Button
                size={ButtonSize.XSmall}
                variant={ButtonVariant.Secondary}
                aria-label={downloadButtonLabel}
                disabled
              >
                {formatMessage(downloadLabel)}
              </Button>
            </>
          )}
          {showImpulseSelect && (
            <AiModelTableImpulseSelect
              modelName={model.name}
              impulses={impulses}
              selectedImpulse={selectedImpulse}
              isDisabled={isReadOnlyApp}
              onChange={handleImpulseChange}
            />
          )}
          {showStorageWarning && (
            <ModelAlert
              label={storageLabel}
              severity={diskUsageWarning?.severity}
            />
          )}
          {showIconDownload && (
            <IconButton
              Icon={DownloadIcon}
              label={downloadButtonLabel}
              size={ButtonSize.XSmall}
              variant={ButtonVariant.Secondary}
              onClick={handleDownload}
            />
          )}
          {showTextDownload && (
            <Button
              size={ButtonSize.XSmall}
              variant={ButtonVariant.Secondary}
              aria-label={downloadButtonLabel}
              onClick={handleDownload}
            >
              {formatMessage(downloadLabel)}
            </Button>
          )}
          {showMenu && (
            <AiModelTableMenu
              modelName={model.name}
              canEdit={isEdgeImpulse}
              canUninstall={canUninstall}
              onEdit={handleEdit}
              onUninstall={handleUninstall}
            />
          )}
        </>
      )}
    </div>
  );
}

function ModelAlert({
  label,
  severity = 'warning',
}: {
  label: string;
  severity?: 'warning' | 'error';
}): ReactElement {
  const Icon =
    severity === 'error' ? IconStatusAttentionErrorOutlineFilled : Warning;
  const {
    props: tooltipProps,
    renderTooltip,
    setShowTooltip,
    isTooltipVisible,
  } = useTooltip({ content: label, ariaLabel: label });

  return (
    <div
      {...tooltipProps}
      className={styles['model-alert']}
      data-severity={severity}
    >
      <button
        type="button"
        aria-label={label}
        aria-describedby={tooltipProps['aria-describedby']}
        onFocus={(): void => setShowTooltip(true)}
        onBlur={(): void => setShowTooltip(false)}
        onClick={(): void => setShowTooltip(true)}
      >
        <Icon aria-hidden="true" focusable="false" />
      </button>
      {isTooltipVisible && renderTooltip()}
    </div>
  );
}
