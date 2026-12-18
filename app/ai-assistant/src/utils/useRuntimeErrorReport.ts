import { useCallback, useEffect, useRef } from 'react';

import { AgentId } from '../services';
import { takeRuntimeError, takeRuntimeErrors } from '../store';

const errorText = (e: unknown): string =>
  e instanceof Error ? e.message : String(e);

// Shows runtime operation failures in a view: its own, while it is mounted, and on mount the ones
// whose view had unmounted. The store keeps each failure until one view takes it.
export const useRuntimeErrorReport = (
  onError: (message: string) => void,
): ((agentId: AgentId, e: unknown) => void) => {
  const mountedRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;
    takeRuntimeErrors().forEach(onError);
    return (): void => {
      mountedRef.current = false;
    };
  }, [onError]);

  return useCallback(
    (agentId: AgentId, e: unknown): void => {
      if (!mountedRef.current) {
        return;
      }
      // A failure before the operation started (one already running) is not stored.
      onError(takeRuntimeError(agentId) ?? errorText(e));
    },
    [onError],
  );
};
