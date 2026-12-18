import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { RuntimeProgress } from '../services';
import { useAiAssistantStore } from './aiAssistantStore';
import {
  cancelRuntimeOperation,
  runRuntimeOperation,
  takeRuntimeError,
} from './runtimeOperation';

const services = vi.hoisted(() => ({
  cancelInstall: vi.fn<(agentId: string) => Promise<void>>(),
  handlers: new Set<(p: RuntimeProgress) => void>(),
}));

vi.mock('../services', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../services')>()),
  cancelInstall: services.cancelInstall,
  onProgress: (handler: (p: RuntimeProgress) => void): VoidFunction => {
    services.handlers.add(handler);
    return (): void => {
      services.handlers.delete(handler);
    };
  },
}));

const emit = (p: RuntimeProgress): void =>
  services.handlers.forEach((handler) => handler(p));

// An action the test settles by hand.
const held = (): {
  action: () => Promise<void>;
  resolve: VoidFunction;
  reject: (e: Error) => void;
} => {
  let resolve: VoidFunction = () => undefined;
  let reject: (e: Error) => void = () => undefined;
  const promise = new Promise<void>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { action: () => promise, resolve, reject };
};

const operations = (): ReturnType<
  typeof useAiAssistantStore.getState
>['runtimeOperations'] => useAiAssistantStore.getState().runtimeOperations;

describe('runRuntimeOperation', () => {
  beforeEach(() => {
    services.cancelInstall.mockReset().mockResolvedValue(undefined);
    services.handlers.clear();
    useAiAssistantStore.setState({ runtimeOperations: {}, runtimeErrors: {} });
  });

  it('files each agent progress under that agent, and clears it when done', async () => {
    const claude = held();
    const opencode = held();
    const claudeDone = runRuntimeOperation(
      { agentId: 'claude', kind: 'install' },
      claude.action,
    );
    const opencodeDone = runRuntimeOperation(
      { agentId: 'opencode', kind: 'install' },
      opencode.action,
    );

    emit({ agent: 'claude', phase: 'npm', pct: 90 });
    emit({ agent: 'opencode', phase: 'download', pct: 10 });

    expect(operations().claude?.progress?.pct).toBe(90);
    expect(operations().opencode?.progress?.pct).toBe(10);
    claude.resolve();
    await expect(claudeDone).resolves.toBe(true);
    expect(operations().claude).toBeUndefined();
    opencode.resolve();
    await expect(opencodeDone).resolves.toBe(true);
    expect(operations()).toEqual({});
  });

  // Go runs one operation per agent, so another agent's failure must not clear this one.
  it('keeps a running operation when another agent fails', async () => {
    const claude = held();
    const claudeDone = runRuntimeOperation(
      { agentId: 'claude', kind: 'install' },
      claude.action,
    );

    await expect(
      runRuntimeOperation({ agentId: 'opencode', kind: 'install' }, () =>
        Promise.reject(new Error('disk full')),
      ),
    ).rejects.toThrow('disk full');

    expect(operations()).toEqual({ claude: { kind: 'install' } });
    claude.resolve();
    await claudeDone;
  });

  it('refuses a second run for an agent, and keeps the first one', async () => {
    const first = held();
    const firstDone = runRuntimeOperation(
      { agentId: 'claude', kind: 'install' },
      first.action,
    );
    const second = vi.fn(async () => undefined);

    await expect(
      runRuntimeOperation({ agentId: 'claude', kind: 'install' }, second),
    ).rejects.toThrow('already in progress');

    expect(second).not.toHaveBeenCalled();
    expect(operations()).toEqual({ claude: { kind: 'install' } });
    first.resolve();
    await expect(firstDone).resolves.toBe(true);
    expect(operations()).toEqual({});
  });

  it('resolves to false only for the agent that was cancelled', async () => {
    const claude = held();
    const opencode = held();
    const claudeDone = runRuntimeOperation(
      { agentId: 'claude', kind: 'install' },
      claude.action,
    );
    const opencodeDone = runRuntimeOperation(
      { agentId: 'opencode', kind: 'install' },
      opencode.action,
    );

    await cancelRuntimeOperation('claude');
    claude.reject(new Error('cancelled'));
    opencode.reject(new Error('network down'));

    await expect(claudeDone).resolves.toBe(false);
    await expect(opencodeDone).rejects.toThrow('network down');
    expect(services.cancelInstall).toHaveBeenCalledWith('claude');
    // Kept for a view to show; a cancel is not a failure.
    expect(useAiAssistantStore.getState().runtimeErrors).toEqual({
      opencode: 'network down',
    });
    expect(takeRuntimeError('opencode')).toBe('network down');
    expect(useAiAssistantStore.getState().runtimeErrors).toEqual({});
  });
});
