import { Key, useState } from 'react';

import { AiModelProps } from '../../../../ai-model/AiModel.type';
import {
  canDownloadModel,
  canUninstallModel,
  getAiModelCardState,
} from '../../../../ai-model/helpers';
import { EdgeImpulseModelState } from '../../../../ai-model/subcomponents/ai-model-edge-impulse/useEdgeImpulseModel';

export interface AiModelTableActionsProps
  extends Omit<AiModelProps, 'selectedModelId'>,
    EdgeImpulseModelState {
  modelState: ReturnType<typeof getAiModelCardState>;
  cancelModelDownload: (modelId: string) => void;
}

interface AiModelTableActionsState {
  showActions: boolean;
  showMenu: boolean;
  showImpulseSelect: boolean;
  showMissingModelWarning: boolean;
  showMissingImpulse: boolean;
  showStorageWarning: boolean;
  canDownload: boolean;
  isInsufficientSpace: boolean;
  canUninstall: boolean;
  isBusy: boolean;
  isDownloading: boolean;
  isUninstalling: boolean;
  isUpdating: boolean;
  isRemovalDialogOpen: boolean;
  onRemovalDialogOpenChange: (open: boolean) => void;
  handleImpulseChange: (impulseId: Key) => void;
  handleDownload: () => void;
  handleCancelDownload: () => void;
  handleEdit: () => void;
  handleUninstall: () => void;
}

export function useAiModelTableActions({
  model,
  modelState,
  impulses,
  selectedImpulse,
  setSelectedImpulseId,
  modelDownloadInfo,
  diskUsageWarning,
  inUseModelId,
  onModelSelect,
  isReadOnlyApp,
  isInstalledInApp,
  isUninstalling: isModelUninstalling,
  downloadEIModel,
  downloadGenericModel,
  cancelModelDownload,
  openModelPage,
  removeModel,
}: AiModelTableActionsProps): AiModelTableActionsState {
  const {
    allowsInstallActions,
    isEdgeImpulse,
    isModelInUse,
    isInUseModelMissing,
  } = modelState;
  const { edgeImpulseProps, isBuiltIn } = model;
  const [isRemovalDialogOpen, setIsRemovalDialogOpen] = useState(false);

  const isUninstalling = Boolean(
    allowsInstallActions && isModelUninstalling?.(model.id),
  );
  const isDownloading = Boolean(
    modelDownloadInfo?.isDownloading || model.isPlaceholder,
  );
  const isBusy = isUninstalling || isDownloading;
  const isUpdating = Boolean(selectedImpulse?.isOutdated);
  const canDownloadImpulse = Boolean(
    selectedImpulse && (!selectedImpulse.isInstalled || isUpdating),
  );
  const canDownload = isEdgeImpulse
    ? canDownloadImpulse
    : canDownloadModel(model);
  const hasUninstallableModel = isEdgeImpulse
    ? Boolean(selectedImpulse?.isInstalled)
    : canUninstallModel(model);
  const canUninstall = !isBuiltIn && hasUninstallableModel;
  const showMenu = canUninstall;
  const isInsufficientSpace = diskUsageWarning?.severity === 'error';
  const showStorageWarning =
    canDownload && !isBusy && Boolean(diskUsageWarning);
  const isMissingImpulse = isEdgeImpulse && impulses.length === 0;
  const showMissingImpulse = isMissingImpulse && !isBusy;
  const showMissingModelWarning =
    isInUseModelMissing &&
    !isBusy &&
    !showStorageWarning &&
    !showMissingImpulse;
  const showImpulseSelect = isEdgeImpulse && impulses.length > 1;
  const hasActions =
    showMenu || canDownload || showMissingModelWarning || showMissingImpulse;
  const showActions = isBusy || (allowsInstallActions && hasActions);

  const handleImpulseChange = (impulseId: Key): void => {
    const impulse = impulses.find((item) => item.id === impulseId);
    setSelectedImpulseId(impulse?.id);

    if (isReadOnlyApp || !isModelInUse) {
      return;
    }
    if (
      !impulse?.installedModelId ||
      impulse.installedModelId === inUseModelId
    ) {
      return;
    }

    onModelSelect?.(impulse.installedModelId);
  };

  const handleDownload = (): void => {
    if (!canDownload || isBusy) {
      return;
    }
    const canDownloadFromEdgeImpulse =
      isEdgeImpulse && edgeImpulseProps != null && selectedImpulse != null;

    if (canDownloadFromEdgeImpulse) {
      // The download flow has already shown the error to the user.
      downloadEIModel?.(edgeImpulseProps.projectId, selectedImpulse.id)?.catch(
        () => undefined,
      );
      return;
    }

    downloadGenericModel?.(model.id);
  };

  const handleEdit = (): void => {
    openModelPage?.(
      edgeImpulseProps?.projectId ?? model.id,
      selectedImpulse?.id,
    );
  };

  const handleCancelDownload = (): void => {
    cancelModelDownload(model.id);
  };

  const handleUninstall = (): void => {
    if (isModelInUse || isInstalledInApp) {
      setIsRemovalDialogOpen(true);
      return;
    }

    const modelIdToRemove = isEdgeImpulse
      ? selectedImpulse?.installedModelId ?? ''
      : model.id;
    removeModel?.(modelIdToRemove);
  };

  return {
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
    onRemovalDialogOpenChange: setIsRemovalDialogOpen,
    handleImpulseChange,
    handleDownload,
    handleCancelDownload,
    handleEdit,
    handleUninstall,
  };
}
