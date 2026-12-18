import { ChatStop } from '@cloud-editor-mono/images/assets/icons';
import { ReactElement } from 'react';

import { ArcSpinner } from '../../../../../../essential/loader';
import { useI18n } from '../../../../../../i18n/useI18n';
import { messages as modelMessages } from '../../../../ai-model/messages';
import { ButtonSize, ButtonVariant } from '../../../../essential/button';
import { IconButton } from '../../../../essential/icon-button';
import styles from './ai-models-table.module.scss';
import { messages } from './messages';

interface AiModelTableProgressProps {
  modelName: string;
  isUninstalling: boolean;
  isDownloading: boolean;
  percentage?: number;
  onCancelDownload: () => void;
}

function getDownloadProgress(
  percentage: number | undefined,
): number | undefined {
  if (percentage == null || !Number.isFinite(percentage)) {
    return undefined;
  }

  return Math.max(0, Math.min(100, Math.round(percentage)));
}

export function AiModelTableProgress({
  modelName,
  isUninstalling,
  isDownloading,
  percentage,
  onCancelDownload,
}: AiModelTableProgressProps): ReactElement {
  const { formatMessage } = useI18n();
  const progress = getDownloadProgress(percentage);
  const showStopDownload = isDownloading && !isUninstalling;

  const getLabel = (): string => {
    if (isUninstalling) {
      return formatMessage(modelMessages.aiModelUninstallingLabel);
    }
    if (progress == null) {
      return formatMessage(messages.downloading);
    }
    return formatMessage(messages.downloadingProgress, { progress });
  };

  return (
    <>
      <div className={styles['progress']} role="status">
        <span className={styles['progress-spinner']} aria-hidden="true">
          <ArcSpinner />
        </span>
        <span>{getLabel()}</span>
      </div>
      {showStopDownload && (
        <IconButton
          Icon={ChatStop}
          label={formatMessage(messages.stopDownload, { model: modelName })}
          size={ButtonSize.XSmall}
          variant={ButtonVariant.Secondary}
          onClick={onCancelDownload}
        />
      )}
    </>
  );
}
