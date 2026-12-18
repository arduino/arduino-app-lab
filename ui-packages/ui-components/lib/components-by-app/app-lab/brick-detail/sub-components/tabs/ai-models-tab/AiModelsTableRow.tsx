import { memo, ReactElement } from 'react';

import { useI18n } from '../../../../../../i18n/useI18n';
import { formatBytes } from '../../../../../../utils';
import {
  AiModelProps,
  EDGE_IMPULSE_SOURCE,
} from '../../../../ai-model/AiModel.type';
import {
  allowedMetadataTags,
  getAiModelCardState,
  getModelDisplayName,
} from '../../../../ai-model/helpers';
import { messages as modelMessages } from '../../../../ai-model/messages';
import { useEdgeImpulseModel } from '../../../../ai-model/subcomponents/ai-model-edge-impulse/useEdgeImpulseModel';
import { TableCell, TableRow } from '../../../../essential/table';
import { useTooltip } from '../../../../essential/tooltip';
import styles from './ai-models-table.module.scss';
import { AiModelInformation } from './AiModelInformation';
import { AiModelTableActions } from './AiModelTableActions';
import { AiModelTableName } from './AiModelTableName';
import { messages } from './messages';
import { useAiModelTableActions } from './useAiModelTableActions';

interface AiModelsTableRowProps extends Omit<AiModelProps, 'selectedModelId'> {
  id: string;
  selectionGroup: string;
  cancelModelDownload: (modelId: string) => void;
}

export const AiModelsTableRow = memo(function AiModelsTableRow(
  props: AiModelsTableRowProps,
): ReactElement {
  const {
    id,
    model,
    inUseModelId,
    readOnly,
    isReadOnlyApp,
    isLockedApp,
    onModelSelect,
    selectionGroup,
    openModelPage,
  } = props;
  const { id: modelId, name, source, metadata, size } = model;
  const { publisher, runtime } = metadata;
  const { formatMessage } = useI18n();
  const impulseState = useEdgeImpulseModel(
    model,
    inUseModelId,
    readOnly,
    isReadOnlyApp,
  );
  const { selectedImpulse } = impulseState;
  const modelState = getAiModelCardState({
    model,
    inUseModelId,
    readOnly,
    isReadOnlyApp,
    isLockedApp,
    ...impulseState,
  });
  const actionsState = useAiModelTableActions({
    ...props,
    ...impulseState,
    modelState,
  });
  const {
    isSelectable,
    isModelInstalled,
    isModelInUse,
    isInUseModelMissing,
    isDisabled,
    isEdgeImpulse,
  } = modelState;
  const { title } = getModelDisplayName(model);
  const modelName = title || '—';
  const modelProvider =
    source || (isEdgeImpulse ? EDGE_IMPULSE_SOURCE : undefined);
  const modelSource = modelProvider
    ? allowedMetadataTags.source.formatFn(modelProvider)
    : undefined;
  const modelSize = size != null ? formatBytes(size) : undefined;
  const { isBusy } = actionsState;
  const canSelectModel = isSelectable && !isBusy;

  const isModelSelectionLocked =
    isReadOnlyApp || (!isModelInstalled && !isInUseModelMissing);

  const isSelectionDisabled =
    isModelSelectionLocked || isBusy || !onModelSelect;

  const selectionTooltipMessage = isReadOnlyApp
    ? modelMessages.aiModelReadOnlyAppTooltip
    : messages.downloadToSelect;

  const {
    props: selectionTooltipProps,
    renderTooltip: renderSelectionTooltip,
  } = useTooltip({ content: formatMessage(selectionTooltipMessage) });

  const handleModelSelect = (): void => {
    if (!canSelectModel) {
      return;
    }

    const modelIdToSelect = selectedImpulse?.installedModelId || modelId;
    onModelSelect?.(modelIdToSelect);
  };
  const onRowAction = canSelectModel ? handleModelSelect : undefined;

  return (
    <TableRow
      id={id}
      textValue={modelName}
      onAction={onRowAction}
      // Outside read-only apps a not-installed row keeps the normal cell
      // colour; only its name is subtle, and the radio stays disabled.
      isDisabled={isReadOnlyApp && isDisabled}
    >
      <TableCell textValue={modelName}>
        <div className={styles['model-cell']}>
          {!readOnly && (
            <span {...selectionTooltipProps} className={styles['selection']}>
              <input
                type="radio"
                name={selectionGroup}
                aria-label={modelName}
                checked={isModelInUse}
                disabled={isSelectionDisabled}
                onChange={handleModelSelect}
                onClick={(event): void => event.stopPropagation()}
              />
              {isModelSelectionLocked && renderSelectionTooltip()}
            </span>
          )}
          <div className={styles['model-name-row']}>
            <AiModelTableName
              name={modelName}
              fullName={name}
              isInUse={isModelInUse}
              isInstalled={isModelInstalled}
            />
            <AiModelInformation
              model={model}
              selectedImpulseId={selectedImpulse?.id}
              openModelPage={openModelPage}
              isInUse={readOnly ? undefined : isModelInUse}
            />
          </div>
        </div>
      </TableCell>
      <TableCell className={styles['metadata']}>{modelSource}</TableCell>
      <TableCell className={styles['metadata']}>{runtime}</TableCell>
      <TableCell className={styles['metadata']}>{publisher}</TableCell>
      <TableCell className={styles['metadata']}>{modelSize}</TableCell>
      <TableCell textValue={formatMessage(messages.actions)}>
        <AiModelTableActions
          {...props}
          {...impulseState}
          modelState={modelState}
          actionsState={actionsState}
        />
      </TableCell>
    </TableRow>
  );
});
