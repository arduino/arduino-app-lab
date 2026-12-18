import {
  Checkmark,
  Download,
  Reload,
  Warning,
} from '@cloud-editor-mono/images/assets/icons';
import {
  AiModelImpulse,
  Button,
  ButtonSize,
  ButtonVariant,
  ProgressBar,
  Select,
} from '@cloud-editor-mono/ui-components/lib/components-by-app/app-lab';
import clsx from 'clsx';
import { ReactNode } from 'react';

import { useI18n } from '../../../../../i18n/useI18n';
import { XXSmall } from '../../../../../typography';
import styles from '../../ai-model.module.scss';
import { AiModelProps } from '../../AiModel.type';
import { isEdgeImpulseModel } from '../../helpers';
import { messages } from '../../messages';

export interface AiModelEdgeImpulseActionsProps {
  model: AiModelProps['model'];
  impulses: AiModelImpulse[];
  selectedImpulse?: AiModelImpulse;
  inUseModelId?: string;
  isModelInUse: boolean;
  isDownloading?: boolean;
  diskUsageWarning?: AiModelProps['diskUsageWarning'];
  setSelectedImpulseId: (impulseId: string | undefined) => void;
  onModelSelect?: AiModelProps['onModelSelect'];
  downloadEIModel?: AiModelProps['downloadEIModel'];
}

/** Impulse selection + download/update + install progress for EI models. */
export const AiModelEdgeImpulseActions: React.FC<
  AiModelEdgeImpulseActionsProps
> = ({
  model,
  impulses,
  selectedImpulse,
  inUseModelId,
  isModelInUse,
  isDownloading,
  diskUsageWarning,
  setSelectedImpulseId,
  onModelSelect,
  downloadEIModel,
}: AiModelEdgeImpulseActionsProps) => {
  const { formatMessage } = useI18n();
  const installedBadge = (
    <span className={styles['impulse-select-installed']}>
      <Checkmark /> {formatMessage(messages.aiModelInstalled)}
    </span>
  );

  return (
    <div className={styles['ai-model-impulse']}>
      {!isDownloading && (
        <>
          <div className={styles['ai-model-impulse-download']}>
            {impulses.length > 1 && (
              <Select
                aria-label={formatMessage(messages.aiModelImpulseLabel)}
                size="small"
                className={styles['impulse-select']}
                items={impulses.map((impulse) => ({
                  id: impulse.id,
                  label: impulse.name,
                }))}
                value={selectedImpulse?.id ?? null}
                renderValue={(item): ReactNode => (
                  <span className={styles['impulse-select-value']}>
                    <span className={styles['impulse-select-name']}>
                      {item.label}
                    </span>
                    {selectedImpulse?.isInstalled && installedBadge}
                  </span>
                )}
                onChange={(key): void => {
                  setSelectedImpulseId(key as string);
                  if (isModelInUse) {
                    const impulse = impulses.find((i) => i.id === key);
                    if (
                      impulse &&
                      impulse.installedModelId &&
                      impulse.installedModelId !== inUseModelId
                    ) {
                      onModelSelect?.(impulse.installedModelId);
                    }
                  }
                }}
              />
            )}
            {impulses.length === 1 &&
            selectedImpulse?.isInstalled &&
            !selectedImpulse.isOutdated ? (
              <span className={styles['ai-model-impulse-installed']}>
                <Checkmark /> {formatMessage(messages.aiModelInstalled)}
              </span>
            ) : (
              <Button
                variant={ButtonVariant.Primary}
                size={ButtonSize.XSmall}
                title={
                  selectedImpulse?.isOutdated
                    ? 'Update model'
                    : 'Download model'
                }
                onClick={(e): void => {
                  e.stopPropagation();
                  model.id &&
                    selectedImpulse &&
                    isEdgeImpulseModel(model) &&
                    downloadEIModel &&
                    downloadEIModel(
                      model.edgeImpulseProps.projectId,
                      selectedImpulse.id,
                    );
                }}
                classes={{
                  button: clsx(
                    styles['download-button'],
                    !(impulses.length > 1) && styles['download-button-text'],
                  ),
                }}
                disabled={
                  !selectedImpulse ||
                  (selectedImpulse.isInstalled && !selectedImpulse.isOutdated)
                }
              >
                {impulses.length > 1
                  ? ''
                  : selectedImpulse?.isOutdated
                  ? 'Update'
                  : 'Download'}
                {selectedImpulse?.isOutdated ? <Reload /> : <Download />}
              </Button>
            )}
          </div>
          {diskUsageWarning && (
            <div className={styles['disk-warning']}>
              <Warning />
              Used: {diskUsageWarning.used} GB of {diskUsageWarning.total} GB
            </div>
          )}
        </>
      )}
      {isDownloading && (
        <div className={styles['impulse-download-progress']}>
          <XXSmall>Installing model...</XXSmall>
          <ProgressBar
            classes={{ progressBar: styles['progress-bar'] }}
            active={true}
          />
        </div>
      )}
    </div>
  );
};
