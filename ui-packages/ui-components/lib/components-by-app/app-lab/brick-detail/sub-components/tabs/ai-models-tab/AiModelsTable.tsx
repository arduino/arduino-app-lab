import { ReactElement, useId } from 'react';

import { useI18n } from '../../../../../../i18n/useI18n';
import {
  AiModelProps,
  BrickDetailModel,
} from '../../../../ai-model/AiModel.type';
import { isEdgeImpulseModel } from '../../../../ai-model/helpers';
import {
  Table,
  TableBody,
  TableColumn,
  TableContainer,
  TableHeader,
} from '../../../../essential/table';
import { BrickModelActions } from './AiModelsTab.type';
import { AiModelsTableRow } from './AiModelsTableRow';
import { messages } from './messages';

// Figma "AI Models: columns": Model fills the free width and the other
// columns keep their width. The spec page lets Actions hug 148-240, but every
// screen shows it at 240. Below the sum of the widths the table scrolls
// sideways with Model pinned.
const MODEL_COLUMN_MIN_WIDTH = 240;
const METADATA_COLUMN_WIDTH = 160;
const MODEL_SIZE_COLUMN_WIDTH = 80;
const ACTIONS_COLUMN_WIDTH = 240;

export interface AiModelsTableProps
  extends Pick<
    AiModelProps,
    | 'inUseModelId'
    | 'onModelSelect'
    | 'readOnly'
    | 'isReadOnlyApp'
    | 'isLockedApp'
  > {
  models: BrickDetailModel[];
  modelActions: BrickModelActions;
  modelColumnMinWidth?: number;
}

export function AiModelsTable({
  models,
  modelActions,
  modelColumnMinWidth = MODEL_COLUMN_MIN_WIDTH,
  ...selection
}: AiModelsTableProps): ReactElement {
  const { formatMessage } = useI18n();
  const selectionGroup = useId();

  return (
    <TableContainer>
      <Table
        aria-label={formatMessage(
          selection.readOnly ? messages.availableModels : messages.selectModel,
        )}
        keyboardNavigationBehavior="tab"
      >
        <TableHeader>
          <TableColumn isRowHeader isPinned minWidth={modelColumnMinWidth}>
            {formatMessage(messages.model)}
          </TableColumn>
          <TableColumn width={METADATA_COLUMN_WIDTH}>
            {formatMessage(messages.source)}
          </TableColumn>
          <TableColumn width={METADATA_COLUMN_WIDTH}>
            {formatMessage(messages.runtime)}
          </TableColumn>
          <TableColumn width={METADATA_COLUMN_WIDTH}>
            {formatMessage(messages.publisher)}
          </TableColumn>
          <TableColumn width={MODEL_SIZE_COLUMN_WIDTH}>
            {formatMessage(messages.size)}
          </TableColumn>
          <TableColumn hideLabel isActions width={ACTIONS_COLUMN_WIDTH}>
            {formatMessage(messages.actions)}
          </TableColumn>
        </TableHeader>
        <TableBody
          items={models}
          dependencies={[
            modelActions,
            selection.inUseModelId,
            selection.onModelSelect,
            selection.readOnly,
            selection.isReadOnlyApp,
            selection.isLockedApp,
            selectionGroup,
          ]}
          renderEmptyState={(): string => formatMessage(messages.empty)}
        >
          {(model): ReactElement => (
            <AiModelsTableRow
              {...selection}
              id={model.id}
              model={model}
              selectionGroup={selectionGroup}
              diskUsageWarning={modelActions.diskUsageWarning(model.id)}
              modelDownloadInfo={modelActions.getDownloadInfo(
                isEdgeImpulseModel(model)
                  ? model.edgeImpulseProps.projectId
                  : model.id,
              )}
              downloadEIModel={modelActions.downloadEIModel}
              downloadGenericModel={modelActions.downloadGenericModel}
              cancelModelDownload={modelActions.cancelModelDownload}
              removeModel={modelActions.removeModel}
              openModelPage={modelActions.openModelPage}
              isUninstalling={modelActions.isModelUninstalling}
              isInstalledInApp={modelActions.isModelInstalledInApp(model)}
            />
          )}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
