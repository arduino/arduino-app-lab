/**
 * Unit tests for useRuntimeLogic: the provider that drives run/stop actions and
 * feeds the app-lab console. Only the orchestrator SSE services are stubbed, so
 * the tests exercise the hook's own orchestration.
 *
 * The stubs capture the handlers each stream is opened with (`startAppHandlers` /
 * `stopAppHandlers`), which is what lets the tests replay an orchestrator failure
 * at the exact moment a real instant failure would arrive: while the handlers
 * handed to the stream are the ones created before the action updated state.
 */

import { findPorts } from '@cloud-editor-mono/domain/src/services/services-by-app/app-lab';
import {
  AppDetailedInfo,
  EventSourceFatalError,
  EventSourceHandlers,
  SERVER_CLOSED_ERROR_CODE,
  StreamEventType,
} from '@cloud-editor-mono/infrastructure';
import {
  CONSOLE_SOURCE_KEYS,
  ConsoleSource,
} from '@cloud-editor-mono/ui-components/lib/components-by-app/app-lab';
import { QueryClient } from '@tanstack/react-query';
import {
  act,
  renderHook,
  RenderHookResult,
  waitFor,
} from '@testing-library/react';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  MockInstance,
  vi,
} from 'vitest';

import TestProviderWrapper from '../../../../tests-setup';
import { BoardScopedQuery } from '../../boardScopedQuery';
import { sendAppLabNotification } from '../../features/notifications';
import { usePreparationDialogStore } from '../../store/preparationDialog';
import { useRuntimeLogic } from './runtimeContextProvider.logic';

const navigateMock = vi.hoisted(() => vi.fn());

vi.mock('@tanstack/react-router', async () => ({
  ...(await vi.importActual<typeof import('@tanstack/react-router')>(
    '@tanstack/react-router',
  )),
  useNavigate: (): typeof navigateMock => navigateMock,
}));

const h = vi.hoisted(() => ({
  startAppHandlers: [] as EventSourceHandlers[],
  stopAppHandlers: [] as EventSourceHandlers[],
  restartCalls: [] as {
    id: string;
    handlers: EventSourceHandlers;
  }[],
  appsStatus: {} as {
    apps?: AppDetailedInfo[];
    appsUpdatedAt?: number;
    runningApp?: AppDetailedInfo;
    failedApp?: AppDetailedInfo;
  },
}));

vi.mock(
  '@cloud-editor-mono/domain/src/services/services-by-app/app-lab',
  () => ({
    startApp: vi.fn(async (_id: string, handlers: EventSourceHandlers) => {
      h.startAppHandlers.push(handlers);
    }),
    stopApp: vi.fn(async (_id: string, handlers: EventSourceHandlers) => {
      h.stopAppHandlers.push(handlers);
    }),
    restartApp: vi.fn(
      async (id: string, handlers: EventSourceHandlers): Promise<void> => {
        h.restartCalls.push({ id, handlers });
      },
    ),
    getApps: vi.fn(async () => []),
    getAppStatus: vi.fn(async () => undefined),
    getAppLogs: vi.fn(async () => undefined),
    getSerialMonitorLogs: vi.fn(async () => undefined),
    findPorts: vi.fn(async () => []),
    forwardNonUIPort: vi.fn(async () => undefined),
    openUIWhenReady: vi.fn(async () => undefined),
    // Subscription, so it has to hand back an unsubscribe the effect can call on cleanup.
    onAgentStartedApp: vi.fn(() => () => undefined),
  }),
);

vi.mock('./hooks/useAppsStatus', () => ({
  default: (): typeof h.appsStatus => h.appsStatus,
}));

vi.mock('../../features/notifications', () => ({
  sendAppLabNotification: vi.fn(),
}));

const app = {
  id: 'app-1',
  name: 'My App',
  status: 'stopped',
} as AppDetailedInfo;

const FAILURE = 'another app is already running';

const emitFailure = async (handlers: EventSourceHandlers): Promise<void> => {
  await act(async () => {
    handlers.onmessage?.({
      id: '',
      event: StreamEventType.Error,
      data: JSON.stringify({ code: 'APP_ALREADY_RUNNING', message: FAILURE }),
    });
  });
};

const NOT_PREPARED =
  'app is not prepared: model "yolox" for brick "arduino:object_detection" is not installed';

const emitNotPrepared = async (
  handlers: EventSourceHandlers,
): Promise<void> => {
  await act(async () => {
    handlers.onmessage?.({
      id: '',
      event: StreamEventType.Error,
      data: JSON.stringify({ code: 'not_prepared', message: NOT_PREPARED }),
    });
  });
};

// The daemon ends a successful action with progress 100, then closes the stream.
const finishStream = async (handlers: EventSourceHandlers): Promise<void> => {
  await act(async () => {
    handlers.onmessage?.({
      id: '',
      event: StreamEventType.Progress,
      data: JSON.stringify({ name: '', progress: 100 }),
    });
  });
  await act(async () => {
    handlers.onmessage?.({
      id: '',
      event: StreamEventType.Error,
      data: JSON.stringify({ code: SERVER_CLOSED_ERROR_CODE }),
    });
  });
};

// The reload tests run on fake timers: a reload waits 3 s, then the 500 ms notify debounce.
const advance = async (ms: number): Promise<void> => {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
};

// `appsUpdatedAt` 1 is a list fetched before the restart stream ended.
const appsStatusOf = (
  status: AppDetailedInfo['status'],
  appsUpdatedAt = Number.MAX_SAFE_INTEGER,
): typeof h.appsStatus => {
  const current = { ...app, status } as AppDetailedInfo;
  return {
    apps: [current],
    appsUpdatedAt,
    runningApp: status === 'running' ? current : undefined,
    failedApp: status === 'failed' ? current : undefined,
  };
};

const refreshedQueries = (
  invalidate: MockInstance<QueryClient['invalidateQueries']>,
): unknown[] =>
  invalidate.mock.calls.map(([filters]) => filters?.queryKey?.[0]);

const BRICK_QUERIES = [
  BoardScopedQuery.BRICK_RELEASES,
  BoardScopedQuery.GET_BRICK_DETAILS,
  BoardScopedQuery.LIST_BRICKS,
  BoardScopedQuery.APP_BRICKS,
];

const startupSourceOf = (
  result: RenderHookResult<
    ReturnType<typeof useRuntimeLogic>,
    unknown
  >['result'],
): ConsoleSource | undefined =>
  result.current.consoleState.consoleSources[app.id]?.[
    CONSOLE_SOURCE_KEYS.STARTUP
  ];

const renderRuntime = (): RenderHookResult<
  ReturnType<typeof useRuntimeLogic>,
  unknown
> => renderHook(() => useRuntimeLogic(), { wrapper: TestProviderWrapper });

describe('useRuntimeLogic', () => {
  beforeEach(() => {
    h.startAppHandlers.length = 0;
    h.stopAppHandlers.length = 0;
    h.restartCalls.length = 0;
    h.appsStatus = {};
    navigateMock.mockClear();
    vi.mocked(findPorts).mockClear();
    vi.mocked(sendAppLabNotification).mockClear();
    usePreparationDialogStore.getState().setOpen(false);
  });

  it('writes a run failure to the startup console on the first attempt', async () => {
    const { result } = renderRuntime();

    await act(async () => {
      await result.current.runtimeActions.runAction(app);
    });
    await emitFailure(h.startAppHandlers[0]);

    expect(startupSourceOf(result)?.subject.getValue().value).toContain(
      FAILURE,
    );
    expect(startupSourceOf(result)?.style).toBe('error');
  });

  it('keeps writing run failures to the startup console on later attempts', async () => {
    const { result } = renderRuntime();

    await act(async () => {
      await result.current.runtimeActions.runAction(app);
    });
    await emitFailure(h.startAppHandlers[0]);

    await act(async () => {
      await result.current.runtimeActions.runAction(app);
    });
    await emitFailure(h.startAppHandlers[1]);

    expect(startupSourceOf(result)?.subject.getValue().value).toContain(
      FAILURE,
    );
    expect(startupSourceOf(result)?.style).toBe('error');
  });

  it('writes a stop failure to the startup console on the first attempt', async () => {
    const { result } = renderRuntime();

    await act(async () => {
      await result.current.runtimeActions.stopAction({
        ...app,
        status: 'running',
      });
    });
    await emitFailure(h.stopAppHandlers[0]);

    expect(startupSourceOf(result)?.subject.getValue().value).toContain(
      FAILURE,
    );
    expect(startupSourceOf(result)?.style).toBe('error');
  });

  it('asks to prepare a release the board says is not prepared, then runs it', async () => {
    const release = { ...app, release: true } as AppDetailedInfo;
    const { result } = renderRuntime();

    await act(async () => {
      await result.current.runtimeActions.runAction(release);
    });
    await emitNotPrepared(h.startAppHandlers[0]);

    const dialog = usePreparationDialogStore.getState();
    expect(dialog.open).toBe(true);
    expect(dialog.appId).toBe(app.id);
    expect(dialog.appName).toBe(app.name);

    await act(async () => {
      dialog.onPrepared?.();
    });
    expect(h.startAppHandlers).toHaveLength(2);
  });

  describe('Brick install status', () => {
    let invalidate: MockInstance<QueryClient['invalidateQueries']>;

    beforeEach(() => {
      invalidate = vi.spyOn(QueryClient.prototype, 'invalidateQueries');
    });

    afterEach(() => {
      invalidate.mockRestore();
    });

    it('refreshes the Brick queries when a run succeeds', async () => {
      const { result } = renderRuntime();

      await act(async () => {
        await result.current.runtimeActions.runAction(app);
      });
      expect(refreshedQueries(invalidate)).not.toContain(
        BoardScopedQuery.BRICK_RELEASES,
      );
      await finishStream(h.startAppHandlers[0]);

      expect(refreshedQueries(invalidate)).toEqual(
        expect.arrayContaining(BRICK_QUERIES),
      );
    });

    it('refreshes the Brick queries when a run fails', async () => {
      const { result } = renderRuntime();

      await act(async () => {
        await result.current.runtimeActions.runAction(app);
      });
      expect(refreshedQueries(invalidate)).not.toContain(
        BoardScopedQuery.BRICK_RELEASES,
      );
      await emitFailure(h.startAppHandlers[0]);

      expect(refreshedQueries(invalidate)).toEqual(
        expect.arrayContaining(BRICK_QUERIES),
      );
    });

    it('refreshes the Brick queries when a reload succeeds', async () => {
      const { result } = renderRuntime();

      await act(async () => {
        result.current.runtimeActions.reloadAction(app);
      });
      expect(refreshedQueries(invalidate)).not.toContain(
        BoardScopedQuery.BRICK_RELEASES,
      );
      await finishStream(h.restartCalls[0].handlers);

      expect(refreshedQueries(invalidate)).toEqual(
        expect.arrayContaining(BRICK_QUERIES),
      );
    });

    it('does not refresh the Brick queries when a stop fails', async () => {
      const { result } = renderRuntime();

      await act(async () => {
        await result.current.runtimeActions.stopAction({
          ...app,
          status: 'running',
        });
      });
      await emitFailure(h.stopAppHandlers[0]);

      expect(refreshedQueries(invalidate)).not.toContain(
        BoardScopedQuery.BRICK_RELEASES,
      );
    });

    it('refreshes the Brick queries when a reload fails', async () => {
      const { result } = renderRuntime();

      await act(async () => {
        result.current.runtimeActions.reloadAction(app);
      });
      expect(refreshedQueries(invalidate)).not.toContain(
        BoardScopedQuery.BRICK_RELEASES,
      );
      await emitFailure(h.restartCalls[0].handlers);

      expect(refreshedQueries(invalidate)).toEqual(
        expect.arrayContaining(BRICK_QUERIES),
      );
    });
  });

  it('reports a run as failed when another App is already failed', async () => {
    const otherApp = {
      ...app,
      id: 'other-app',
      name: 'Other App',
      status: 'failed',
    } as AppDetailedInfo;
    const { result, rerender } = renderRuntime();

    await act(async () => {
      await result.current.runtimeActions.runAction(app);
    });
    await finishStream(h.startAppHandlers[0]);
    h.appsStatus = {
      apps: [otherApp, { ...app, status: 'failed' } as AppDetailedInfo],
      appsUpdatedAt: Number.MAX_SAFE_INTEGER,
      failedApp: otherApp,
    };
    await act(async () => rerender());

    await waitFor(() =>
      expect(result.current.runtimeActions.currentActionStatus).toBe('errored'),
    );
    expect(sendAppLabNotification).toHaveBeenCalledWith(
      expect.objectContaining({
        message: 'My App failed to start',
        variant: 'error',
      }),
    );
  });

  it('does not report a run of a failed App as failed from the list fetched before the run', async () => {
    h.appsStatus = appsStatusOf('failed', 1);
    const { result, rerender } = renderRuntime();

    await act(async () => {
      await result.current.runtimeActions.runAction(app);
    });
    await finishStream(h.startAppHandlers[0]);
    await act(async () => rerender());
    await act(() => new Promise((resolve) => setTimeout(resolve, 700)));

    expect(sendAppLabNotification).not.toHaveBeenCalled();
    expect(result.current.runtimeActions.currentActionStatus).toBe('pending');

    h.appsStatus = appsStatusOf('running');
    await act(async () => rerender());

    await waitFor(() =>
      expect(sendAppLabNotification).toHaveBeenCalledWith(
        expect.objectContaining({ message: 'My App is now running' }),
      ),
    );
    expect(sendAppLabNotification).toHaveBeenCalledTimes(1);
  });

  it('asks for the App list when the start stream ends', async () => {
    const invalidate = vi.spyOn(QueryClient.prototype, 'invalidateQueries');
    const { result } = renderRuntime();

    await act(async () => {
      await result.current.runtimeActions.runAction(app);
    });
    await finishStream(h.startAppHandlers[0]);

    expect(refreshedQueries(invalidate)).toContain(
      BoardScopedQuery.LIST_MY_APPS,
    );
    invalidate.mockRestore();
  });

  it('does not ask to prepare an App that is not a release', async () => {
    const { result } = renderRuntime();

    await act(async () => {
      await result.current.runtimeActions.runAction(app);
    });
    await emitNotPrepared(h.startAppHandlers[0]);

    expect(usePreparationDialogStore.getState().open).toBe(false);
  });
  describe('reloadAction', () => {
    const runningApp = { ...app, status: 'running' } as AppDetailedInfo;

    beforeEach(() => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    // The status stream reports the App's new state as the restart stream ends.
    const reloadUntilStatus = async (
      status: typeof h.appsStatus,
    ): Promise<{
      result: RenderHookResult<
        ReturnType<typeof useRuntimeLogic>,
        unknown
      >['result'];
      rerender: () => void;
      lines: string[];
    }> => {
      h.appsStatus = appsStatusOf('running', 1);
      const { result, rerender } = renderRuntime();

      await act(async () => {
        result.current.runtimeActions.reloadAction(runningApp);
      });

      // The subject replays its latest value, which is the line written at the start.
      const lines: string[] = [];
      startupSourceOf(result)?.subject.subscribe((line) =>
        lines.push(line.value),
      );

      await finishStream(h.restartCalls[0].handlers);
      h.appsStatus = status;
      await act(async () => rerender());

      return { result, rerender, lines };
    };

    it('reports a reload as done once the App has stayed running for 3 s', async () => {
      const { result, lines } = await reloadUntilStatus(
        appsStatusOf('running'),
      );

      await advance(2000);
      expect(result.current.runtimeActions.currentActionStatus).toBe('pending');
      expect(sendAppLabNotification).not.toHaveBeenCalled();

      await advance(1600);
      expect(h.restartCalls).toHaveLength(1);
      expect(h.restartCalls[0].id).toBe(app.id);
      expect(lines[0]).toContain('Reloading "My App"');
      expect(lines.join('')).toMatch(/Reloaded in \d+\.\ds/);
      expect(result.current.runtimeActions.currentActionStatus).toBe(
        'succeeded',
      );
      expect(startupSourceOf(result)?.style).toBe('success');
      expect(sendAppLabNotification).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'My App reloaded',
          variant: 'success',
        }),
      );
      // Like Run, a reload opens the App's web UI and forwards its ports.
      expect(findPorts).toHaveBeenCalledWith(app.id);
    });

    it('reports a reload as failed when the App crashes while it stays running', async () => {
      const { result, rerender, lines } = await reloadUntilStatus(
        appsStatusOf('running'),
      );

      await advance(1000);
      h.appsStatus = appsStatusOf('failed');
      await act(async () => rerender());
      await advance(5000);

      expect(result.current.runtimeActions.currentActionStatus).toBe('errored');
      expect(startupSourceOf(result)?.style).toBe('error');
      expect(lines.join('')).not.toMatch(/Reloaded in/);
      expect(sendAppLabNotification).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'My App failed to reload',
          variant: 'error',
        }),
      );
      expect(sendAppLabNotification).not.toHaveBeenCalledWith(
        expect.objectContaining({ variant: 'success' }),
      );
      expect(findPorts).not.toHaveBeenCalled();
    });

    it.each(['failed', 'stopped'] as const)(
      'reports a reload as failed when the App is %s afterwards',
      async (status) => {
        const { result, lines } = await reloadUntilStatus(appsStatusOf(status));

        await advance(600);

        expect(result.current.runtimeActions.currentActionStatus).toBe(
          'errored',
        );
        expect(lines.join('')).not.toMatch(/Reloaded in/);
        expect(sendAppLabNotification).toHaveBeenCalledWith(
          expect.objectContaining({
            message: 'My App failed to reload',
            variant: 'error',
          }),
        );
        expect(findPorts).not.toHaveBeenCalled();
      },
    );

    it('reports a reload as failed when another App is already failed', async () => {
      const otherApp = {
        ...app,
        id: 'other-app',
        name: 'Other App',
        status: 'failed',
      } as AppDetailedInfo;
      const current = { ...app, status: 'failed' } as AppDetailedInfo;
      const { result } = await reloadUntilStatus({
        apps: [otherApp, current],
        appsUpdatedAt: Number.MAX_SAFE_INTEGER,
        failedApp: otherApp,
      });

      await advance(600);

      expect(result.current.runtimeActions.currentActionStatus).toBe('errored');
      expect(sendAppLabNotification).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'My App failed to reload',
          variant: 'error',
        }),
      );
    });

    it.each(['running', 'stopped'] as const)(
      'does not judge a reload by an App list fetched before the stream ended (%s)',
      async (status) => {
        const { result } = await reloadUntilStatus(appsStatusOf(status, 1));

        await advance(5000);

        expect(result.current.runtimeActions.currentActionStatus).toBe(
          'pending',
        );
        expect(sendAppLabNotification).not.toHaveBeenCalled();
      },
    );

    it('sends a stop request when Stop comes after the restart stream ended', async () => {
      const { result } = await reloadUntilStatus(appsStatusOf('starting', 1));

      await act(async () => {
        await result.current.runtimeActions.stopAction({
          ...app,
          status: 'starting',
        } as AppDetailedInfo);
      });
      await advance(5000);

      expect(h.stopAppHandlers).toHaveLength(1);
      expect(result.current.runtimeActions.currentAction).toBe('stop');
      expect(result.current.runtimeActions.currentActionStatus).toBe('pending');
    });

    it('does not report a reload once Stop is pressed', async () => {
      const { result } = await reloadUntilStatus(appsStatusOf('running'));

      // The 3 s wait is over, and the report waits for its 500 ms debounce.
      await advance(3100);
      await act(async () => {
        await result.current.runtimeActions.stopAction({
          ...app,
          status: 'running',
        } as AppDetailedInfo);
      });
      await advance(1000);

      expect(h.stopAppHandlers).toHaveLength(1);
      expect(result.current.runtimeActions.currentAction).toBe('stop');
      expect(result.current.runtimeActions.currentActionStatus).toBe('pending');
      expect(sendAppLabNotification).not.toHaveBeenCalled();
      expect(findPorts).not.toHaveBeenCalled();
    });

    it('waits for the App status before it reports a reload', async () => {
      const { result } = renderRuntime();

      await act(async () => {
        result.current.runtimeActions.reloadAction(app);
      });
      await finishStream(h.restartCalls[0].handlers);
      await advance(5000);

      expect(result.current.runtimeActions.currentActionStatus).toBe('pending');
      expect(sendAppLabNotification).not.toHaveBeenCalled();
    });

    it.each([404, 405])(
      'asks to update the board when the restart endpoint answers %i',
      async (status) => {
        const { result } = renderRuntime();

        await act(async () => {
          result.current.runtimeActions.reloadAction(app);
        });
        await act(async () => {
          try {
            h.restartCalls[0].handlers.onerror?.(
              new EventSourceFatalError(status),
            );
          } catch {
            // the stream rethrows a fatal error to stop retrying
          }
        });

        const [{ message, actions }] = vi.mocked(sendAppLabNotification).mock
          .calls[0];
        expect(message).toBe(
          'You need to update your board to enable this feature',
        );
        expect(actions?.[0].text).toBe('Update');
        actions?.[0].onClick?.({ dismiss: vi.fn() });
        expect(navigateMock).toHaveBeenCalledWith({ to: '/settings' });
        expect(startupSourceOf(result)?.style).not.toBe('error');
        // The board is not in an error state, so the header shows no "Failed".
        expect(result.current.runtimeActions.currentActionStatus).toBe('idle');
      },
    );

    it('marks the reload as errored when it fails', async () => {
      const { result } = renderRuntime();

      await act(async () => {
        result.current.runtimeActions.reloadAction(app);
      });
      await emitFailure(h.restartCalls[0].handlers);

      expect(sendAppLabNotification).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'My App failed to reload',
          variant: 'error',
        }),
      );
      expect(result.current.runtimeActions.currentActionStatus).toBe('errored');
      expect(startupSourceOf(result)?.subject.getValue().value).toContain(
        FAILURE,
      );
    });
  });
});
