import {
  AiModelImpulse,
  BrickDetailModel,
} from '@cloud-editor-mono/ui-components/lib/components-by-app/app-lab';
import { useEffect, useMemo, useState } from 'react';

import { isImpulseOfModelId } from '../../helpers';

export interface EdgeImpulseModelState {
  /** All impulses for the model (empty array for non-EI models). */
  impulses: AiModelImpulse[];
  selectedImpulseId: string | undefined;
  setSelectedImpulseId: (impulseId: string | undefined) => void;
  /** Impulse matching `selectedImpulseId`, if any. */
  selectedImpulse: AiModelImpulse | undefined;
  /** Impulse whose installed model is the one currently in use, if any. */
  impulseInUse: AiModelImpulse | undefined;
}

/**
 * Encapsulates the Edge Impulse impulse selection state: derives the available
 * impulses, tracks the selected one and keeps it initialized to the in-use /
 * installed / first impulse.
 */
export function useEdgeImpulseModel(
  model: BrickDetailModel,
  inUseModelId: string | undefined,
  readOnly: boolean | undefined,
  isReadOnlyApp = false,
): EdgeImpulseModelState {
  const impulses = useMemo(
    () => model.edgeImpulseProps?.impulses || [],
    [model.edgeImpulseProps?.impulses],
  );

  const [selectedImpulseId, setSelectedImpulseId] = useState<
    string | undefined
  >();
  const impulseInUse = useMemo(() => {
    if (!inUseModelId) {
      return undefined;
    }
    return impulses.find(
      (impulse) => impulse.installedModelId === inUseModelId,
    );
  }, [impulses, inUseModelId]);
  const getSelectedImpulse = (): AiModelImpulse | undefined => {
    if (!isReadOnlyApp) {
      return impulses.find((impulse) => impulse.id === selectedImpulseId);
    }

    if (impulseInUse?.id) {
      return impulseInUse;
    }

    if (!inUseModelId) {
      return undefined;
    }
    return impulses.find((impulse) =>
      isImpulseOfModelId(impulse, inUseModelId),
    );
  };
  const selectedImpulse = getSelectedImpulse();

  useEffect(() => {
    const hasSelectedImpulse = impulses.some(
      (impulse) => impulse.id === selectedImpulseId,
    );
    if (hasSelectedImpulse) {
      return;
    }

    const firstInstalledImpulse = impulses.find(
      (impulse) => impulse.isInstalled,
    );
    const notInstalledImpulseInUse = inUseModelId
      ? impulses.find((impulse) => isImpulseOfModelId(impulse, inUseModelId))
      : undefined;
    setSelectedImpulseId(
      impulseInUse?.id ||
        notInstalledImpulseInUse?.id ||
        firstInstalledImpulse?.id ||
        impulses[0]?.id,
    );
  }, [
    impulseInUse,
    impulseInUse?.id,
    impulses,
    inUseModelId,
    readOnly,
    selectedImpulseId,
  ]);

  return {
    impulses,
    selectedImpulseId: isReadOnlyApp ? selectedImpulse?.id : selectedImpulseId,
    setSelectedImpulseId,
    selectedImpulse,
    impulseInUse,
  };
}
