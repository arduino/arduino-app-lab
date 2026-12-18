import { useCallback, useEffect, useMemo, useState } from 'react';

import {
  AgentDescriptor,
  AgentId,
  install,
  listAgents,
  status,
} from '../../../services';
import {
  runRuntimeOperation,
  RuntimeOperationState,
  useAiAssistantStore,
} from '../../../store';
import { type ToastNotice, type ToastVariant } from '../../../ui';
import { useRuntimeErrorReport } from '../../../utils';
import { restartForNewCredential } from '../utils/restartForNewCredential';

export interface ConnectPanelLogic {
  agents: AgentDescriptor[];
  // The card currently expanded into its auth options (after Connect).
  expandedId?: AgentId;
  // Each agent's runtime op in flight, from any view (an installing card shows a spinner).
  operationById: Partial<Record<AgentId, RuntimeOperationState>>;
  // Per-agent runtime install state; undefined while the initial check runs.
  installedById: Partial<Record<AgentId, boolean>>;
  toast?: string;
  dismissToast: VoidFunction;
  // Surface an auth error in the panel toast (passed to the shared auth flow).
  showError: (message: string) => void;
  // A success or warning line for its own toast, as in Settings.
  notice?: ToastNotice;
  dismissNotice: VoidFunction;
  // Where the provider form reports what went well; an error still goes to the error toast.
  notify: (message: string, kind?: ToastVariant) => void;
  // Download + install the agent's runtime dependencies (shown when missing). Resolves to whether it
  // succeeded, so the caller can move straight on to the auth step.
  installRuntime: (agentId: AgentId) => Promise<boolean>;
  // Expand the card to the auth options (shown once the runtime is installed).
  connect: (agentId: AgentId) => void;
  // Collapse the expanded card (auth-flow reset is handled by the caller).
  cancel: VoidFunction;
  // Post-auth: start the agent and flip the store to the connected state.
  finishAuth: (agentId: AgentId) => Promise<void>;
}

export const useConnectPanelLogic = (): ConnectPanelLogic => {
  const agents = useMemo(() => listAgents(), []);
  const setAuth = useAiAssistantStore((s) => s.setAuth);
  const setJustConnected = useAiAssistantStore((s) => s.setJustConnected);
  const setSessionExpired = useAiAssistantStore((s) => s.setSessionExpired);
  const setLastValidatedAt = useAiAssistantStore((s) => s.setLastValidatedAt);
  const installedById = useAiAssistantStore((s) => s.runtimeInstalled);
  const setRuntimeInstalled = useAiAssistantStore((s) => s.setRuntimeInstalled);

  // From the store: an install started in Settings, or before a remount, is still running in Go.
  const operationById = useAiAssistantStore((s) => s.runtimeOperations);

  const [expandedId, setExpandedId] = useState<AgentId>();
  const [toast, setToast] = useState<string>();
  const [notice, setNotice] = useState<ToastNotice>();
  const reportError = useRuntimeErrorReport(setToast);

  // Resolve each agent's runtime install state up front so the card can offer
  // Install (missing) or Connect (present). A failed check reads as missing.
  useEffect(() => {
    let cancelled = false;
    void Promise.all(
      agents.map(async (agent): Promise<readonly [AgentId, boolean]> => {
        try {
          return [agent.id, (await status(agent.id)).installed];
        } catch {
          return [agent.id, false];
        }
      }),
    ).then((entries) => {
      if (!cancelled) {
        entries.forEach(([agentId, installed]) =>
          setRuntimeInstalled(agentId, installed),
        );
      }
    });
    return (): void => {
      cancelled = true;
    };
  }, [agents, setRuntimeInstalled]);

  // Install click: download the runtime dependencies, then mark it installed so the card can move on
  // to the auth step (Connect is the fallback once the caller's auth flow is cancelled).
  const installRuntime = useCallback(
    async (agentId: AgentId): Promise<boolean> => {
      setToast(undefined);
      try {
        return await runRuntimeOperation(
          { agentId, kind: 'install' },
          async () => {
            await install(agentId);
            setRuntimeInstalled(agentId, true);
          },
        );
      } catch (e) {
        reportError(agentId, e);
        return false;
      }
    },
    [setRuntimeInstalled, reportError],
  );

  // Expanding a card is not choosing an agent: nothing has started yet, so nothing is named.
  const connect = useCallback((agentId: AgentId): void => {
    setToast(undefined);
    setExpandedId(agentId);
  }, []);

  const cancel = useCallback((): void => {
    setExpandedId(undefined);
    setToast(undefined);
  }, []);

  const finishAuth = useCallback(
    async (agentId: AgentId): Promise<void> => {
      await restartForNewCredential(agentId);
      setSessionExpired(false);
      setJustConnected(true);
      // The sign-in flow just proved the credential — mark it fresh so a quick re-entry skips the probe.
      setLastValidatedAt(Date.now());
      setAuth(agentId, { authenticated: true, agentId });
      // Not named here: restartForNewCredential moved the process, so it names it. One writer.
    },
    [setAuth, setJustConnected, setSessionExpired, setLastValidatedAt],
  );

  const dismissToast = useCallback((): void => setToast(undefined), []);
  const dismissNotice = useCallback((): void => setNotice(undefined), []);
  const notify = useCallback(
    (message: string, kind: ToastVariant = 'success'): void =>
      kind === 'error'
        ? setToast(message)
        : setNotice({ message, variant: kind }),
    [],
  );

  return {
    agents,
    expandedId,
    operationById,
    installedById,
    toast,
    dismissToast,
    showError: setToast,
    notice,
    dismissNotice,
    notify,
    installRuntime,
    connect,
    cancel,
    finishAuth,
  };
};
