import { ReactElement } from 'react';

import { AddHuggingFaceModelDialog } from '../../../../../../dialogs/app-lab/add-hugging-face-model-dialog/AddHuggingFaceModelDialog';
import { TrainNewModelDialog } from '../../../../../../dialogs/app-lab/train-new-model-dialog/TrainNewModelDialog';
import { useI18n } from '../../../../../../i18n/useI18n';
import { XXSmall } from '../../../../../../typography';
import { AddModelMenu } from './AddModelMenu';
import styles from './ai-models-table.module.scss';
import { AiModelsTabProps } from './AiModelsTab';
import { AiModelsTable, AiModelsTableProps } from './AiModelsTable';
import { messages } from './messages';

export function AiModelsTableTab({
  models,
  modelActions,
  inUseModelId,
  onModelSelect,
  readOnly = false,
  isReadOnlyApp = false,
  isLockedApp = false,
  trainNewModelEnabled,
  addHuggingFaceModelEnabled = false,
  addHuggingFaceModelDialogProps,
  trainNewModelDialogProps,
  onTrainNewModelClick,
  modelColumnMinWidth,
}: AiModelsTabProps &
  Pick<AiModelsTableProps, 'modelColumnMinWidth'>): ReactElement {
  const { formatMessage } = useI18n();
  return (
    <div className={styles['container']}>
      {!isReadOnlyApp && (
        <div className={styles['header']}>
          <XXSmall bold>
            {formatMessage(
              readOnly ? messages.availableModels : messages.selectModel,
            )}
          </XXSmall>
          <AddModelMenu
            canImport={addHuggingFaceModelEnabled}
            canTrain={trainNewModelEnabled}
            onImport={(): void =>
              addHuggingFaceModelDialogProps?.onOpenChange(true)
            }
            onTrain={onTrainNewModelClick}
          />
        </div>
      )}
      <AiModelsTable
        models={models}
        modelActions={modelActions}
        inUseModelId={inUseModelId}
        onModelSelect={onModelSelect}
        readOnly={readOnly}
        isReadOnlyApp={isReadOnlyApp}
        isLockedApp={isLockedApp}
        modelColumnMinWidth={modelColumnMinWidth}
      />
      {addHuggingFaceModelEnabled && addHuggingFaceModelDialogProps && (
        <AddHuggingFaceModelDialog {...addHuggingFaceModelDialogProps} />
      )}
      {trainNewModelEnabled && trainNewModelDialogProps && (
        <TrainNewModelDialog {...trainNewModelDialogProps} />
      )}
    </div>
  );
}
