import { AgentId, cancelInstall, onProgress, Unsubscribe } from '../services';
import {
  RuntimeOperation,
  RuntimeOperationState,
  useAiAssistantStore,
} from './aiAssistantStore';

const errorText = (e: unknown): string =>
  e instanceof Error ? e.message : String(e);

const operationOf = (agentId: AgentId): RuntimeOperationState | undefined =>
  useAiAssistantStore.getState().runtimeOperations[agentId];

const setOperation = (
  agentId: AgentId,
  next: RuntimeOperationState | undefined,
): void =>
  useAiAssistantStore.setState((state) => {
    const { [agentId]: _, ...others } = state.runtimeOperations;
    return {
      runtimeOperations: next ? { ...others, [agentId]: next } : others,
    };
  });

const setError = (agentId: AgentId, message: string | undefined): void =>
  useAiAssistantStore.setState((state) => {
    const { [agentId]: _, ...others } = state.runtimeErrors;
    return {
      runtimeErrors: message ? { ...others, [agentId]: message } : others,
    };
  });

// Runs a runtime operation and publishes it, with its progress, to the store under its agent.
// Resolves to false when cancelled, true when done; rejects on any other failure, after storing
// it in runtimeErrors for a view to show (see takeRuntimeError).
export const runRuntimeOperation = async (
  { agentId, kind }: RuntimeOperation,
  action: () => Promise<void>,
): Promise<boolean> => {
  // Go refuses it too; refused here, it cannot replace the running entry and then clear it.
  if (operationOf(agentId)) {
    throw new Error('an AI runtime install is already in progress');
  }
  setError(agentId, undefined);
  setOperation(agentId, { kind });
  let unsubscribe: Unsubscribe | undefined;
  try {
    unsubscribe = onProgress((event) => {
      const current = operationOf(agentId);
      if ((event.agent && event.agent !== agentId) || !current) {
        return;
      }
      setOperation(agentId, { ...current, progress: event });
    });
  } catch {
    // No progress host: the operation still runs, without a moving bar.
  }
  try {
    await action();
    return true;
  } catch (e) {
    if (operationOf(agentId)?.cancelRequested) {
      return false;
    }
    setError(agentId, errorText(e));
    throw e;
  } finally {
    unsubscribe?.();
    setOperation(agentId, undefined);
  }
};

// Asks Go to stop the agent's operation; its rejection then resolves runRuntimeOperation to false.
export const cancelRuntimeOperation = async (
  agentId: AgentId,
): Promise<void> => {
  const current = operationOf(agentId);
  if (current) {
    setOperation(agentId, { ...current, cancelRequested: true });
  }
  try {
    await cancelInstall(agentId);
  } catch {
    // Best-effort: the operation's own rejection path resets the running state.
  }
};

// Removes and returns the agent's stored failure, so only one view shows it.
export const takeRuntimeError = (agentId: AgentId): string | undefined => {
  const message = useAiAssistantStore.getState().runtimeErrors[agentId];
  setError(agentId, undefined);
  return message;
};

// Every stored failure, removed: for a view that mounts after the one that started the operation.
export const takeRuntimeErrors = (): string[] => {
  const messages = Object.values(
    useAiAssistantStore.getState().runtimeErrors,
  ).filter((m): m is string => m !== undefined);
  useAiAssistantStore.setState({ runtimeErrors: {} });
  return messages;
};
