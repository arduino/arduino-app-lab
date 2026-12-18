import {
  findPorts,
  forwardNonUIPort,
  onAgentStartedApp,
  openUIWhenReady,
  restartApp,
  startApp,
  stopApp,
} from '@cloud-editor-mono/domain/src/services/services-by-app/app-lab';
import {
  AppDetailedInfo,
  ErrorData,
  isUnsupportedEndpointError,
  MessageData,
} from '@cloud-editor-mono/infrastructure';
import {
  Action,
  ActionStatus,
  CONSOLE_SOURCE_KEYS,
  useI18n,
} from '@cloud-editor-mono/ui-components/lib/components-by-app/app-lab';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { debounce } from 'lodash-es';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { BoardScopedQuery } from '../../boardScopedQuery';
import {
  AppSSEWithId,
  useAppSSE,
} from '../../features/app/app-detail/hooks/useAppSSE';
import { useConsoleSources } from '../../features/app/app-detail/hooks/useConsoleSources';
import { useCurrentAction } from '../../features/app/app-detail/hooks/useCurrentAction';
import { LINE_SEPARATOR } from '../../features/app/app-detail/utils/constants';
import { sendAppLabNotification } from '../../features/notifications';
import { NOT_PREPARED_ERROR_CODE } from '../../features/release/releaseApp';
import { useBoardLifecycleStore } from '../../store/boardLifecycle';
import { usePreparationDialogStore } from '../../store/preparationDialog';
import useAppsStatus from './hooks/useAppsStatus';
import { messages } from './messages';
import { RuntimeContextValue } from './runtimeContext';
import { AiModelRequiredDialogState } from './runtimeContextProvider.type';
import { UseRuntimeLogic } from './runtimeContextProvider.type';

const ANSI_CYAN = '\u001b[36m';
const ANSI_RESET = '\u001b[0m';

// An older daemon answers 404 or 405 for the restart route, depending on the path.
const RESTART_MISSING_STATUSES = [404, 405];

// A reload can leave the App running, so no status change shows that its Python code
// started. The App must stay running this long before the reload counts as done: a
// startup crash turns the status to failed within it. The length is a judgement.
const RELOAD_SETTLE_MS = 3000;

export const useRuntimeLogic: UseRuntimeLogic =
  function (): RuntimeContextValue {
    const { formatMessage } = useI18n();
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const {
      currentAction,
      currentActionStatus,
      send: sendCurrentAction,
    } = useCurrentAction();

    //TODO: See is there is a way to pass it down as a parameter instead of needed it as a ref. We need to evaluate how to have a system that could potentially handle multiple active apps in the future.
    //The ref is needed cause on the if the ActiveApp is not yet set the onMessage callback set it as undefined,
    //and even if the active apps sets later the console remains empty.
    const activeAppRef = useRef<AppDetailedInfo | undefined>(undefined);

    //The activeApp is the app that the user is currently interacting with, not necessarily the one running/default.
    const [activeApp, setActiveApp] = useState<AppDetailedInfo | undefined>();

    const [appStarted, setAppStarted] = useState<boolean>(false);

    const openPreparationDialog = usePreparationDialogStore(
      (state) => state.openFor,
    );
    // The start error handler is declared before runAction, and runs it again
    // once a release is prepared.
    const runActionRef = useRef<
      ((app: AppDetailedInfo) => Promise<void>) | undefined
    >(undefined);
    const [isSwapping, setIsSwapping] = useState<boolean>(false);

    const [aiModelRequiredDialog, setAiModelRequiredDialog] =
      useState<AiModelRequiredDialogState>({ open: false });

    const openAiModelRequired = useCallback(
      (params: { brickId?: string; modelId?: string }): void =>
        setAiModelRequiredDialog({ open: true, ...params }),
      [],
    );

    const closeAiModelRequired = useCallback(
      (): void =>
        setAiModelRequiredDialog((prev) => ({ ...prev, open: false })),
      [],
    );

    const {
      consoleTabs,
      consoleSources,
      activeConsoleTab,
      addConsoleSource,
      setActiveConsoleTab,
      setStyleToSource,
      resetAllSources,
      appendDataToSource: appendData,
      reset: resetConsoleSources,
    } = useConsoleSources();

    const { apps, appsUpdatedAt, defaultApp, runningApp, failedApp } =
      useAppsStatus();

    const selectedBoard = useBoardLifecycleStore(
      (state) => state.selectedConnectedBoard,
    );

    const openUIIfAvailable = useCallback(
      async (app: AppDetailedInfo): Promise<void> => {
        // Temp. work-around for video streaming in examples via port `4912`,
        // the port is not currently exposed in app data by orchestrator
        const requiresVideoStreamPortForward =
          selectedBoard?.connectionType === 'USB' &&
          app.bricks?.some((b) => b.id === 'arduino:video_object_detection');

        if (requiresVideoStreamPortForward) {
          const port = 4912;

          try {
            await forwardNonUIPort(port);
          } catch {
            console.warn(`Could not forward port ${port}`);
          }
        }

        try {
          const allPorts = await findPorts(app.id);
          console.log('Found ports for app', { appId: app.id, allPorts });

          for (const { port, type } of allPorts) {
            try {
              if (type === 'webview') {
                await openUIWhenReady(port, 45);
              } else {
                await forwardNonUIPort(port);
              }
            } catch (error) {
              console.warn(
                `Failed to open/forward port ${port} for app ${app.id}:`,
                error,
              );
            }
          }

          if (allPorts.length === 0) {
            console.error(`No alternative ports found for app ${app.id}`);
            return;
          }
        } catch (error) {
          if (error instanceof AggregateError) {
            console.error('All ports failed:', error.errors);
          } else {
            console.error('An unexpected error occurred:', error);
          }
        }
      },
      [selectedBoard?.connectionType],
    );

    const reloadStartedAtRef = useRef(0);
    // Set when the start or restart stream ends. The daemon has finished the action by then,
    // so an App list fetched later shows where the action left the App.
    const actionStreamEndedAtRef = useRef<number | undefined>(undefined);

    const writeReloadLine = useCallback(
      (appId: string, message: string): void =>
        appendData(
          appId,
          CONSOLE_SOURCE_KEYS.STARTUP,
          {
            id: CONSOLE_SOURCE_KEYS.STARTUP,
            message: `${ANSI_CYAN}${message}${ANSI_RESET}${LINE_SEPARATOR}`,
          },
          true,
        ),
      [appendData],
    );

    // Run and Reload both end when the App status says running or failed.
    // The action stream ends normally also when the App crashes right after starting.
    const notifyAppStatusChange = useMemo(
      () =>
        debounce((success: boolean) => {
          const isReload = currentAction === Action.Reload;

          if (activeApp) {
            setStyleToSource(
              activeApp.id,
              CONSOLE_SOURCE_KEYS.STARTUP,
              success ? 'success' : 'error',
            );

            if (success) {
              if (isReload) {
                // Measured here: the daemon does not report how long the reload took.
                const seconds =
                  ((actionStreamEndedAtRef.current ?? Date.now()) -
                    reloadStartedAtRef.current) /
                  1000;
                writeReloadLine(
                  activeApp.id,
                  formatMessage(messages.reloadFinished, {
                    seconds: seconds.toFixed(1),
                  }),
                );
              }
              openUIIfAvailable(activeApp);
            }
          }

          sendCurrentAction({
            type: success ? 'ACTION_SUCCEEDED' : 'ACTION_FAILED',
          });

          const appName = activeApp?.name ?? '';
          sendAppLabNotification({
            message: isReload
              ? formatMessage(
                  success ? messages.appReloaded : messages.appReloadFailed,
                  { appName },
                )
              : `${appName} ${success ? 'is now running' : 'failed to start'}`,
            variant: success ? 'success' : 'error',
          });
        }, 500),
      [
        activeApp,
        currentAction,
        formatMessage,
        openUIIfAvailable,
        sendCurrentAction,
        setStyleToSource,
        writeReloadLine,
      ],
    );

    const activeAppStatus = apps?.find((a) => a.id === activeApp?.id)?.status;
    const streamEndedAt = actionStreamEndedAtRef.current;
    // An App run or reloaded from `failed` is still `failed` in a list fetched before the
    // stream ended.
    const appsFetchedAfterStream =
      streamEndedAt !== undefined && (appsUpdatedAt ?? 0) > streamEndedAt;

    // Not `failedApp`: it is the first failed App in the list, which can be another App.
    useEffect(() => {
      if (
        activeApp &&
        activeAppStatus === 'failed' &&
        appStarted &&
        appsFetchedAfterStream
      ) {
        notifyAppStatusChange(false);
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [activeApp, activeAppStatus, appStarted, appsFetchedAfterStream]);

    useEffect(() => {
      // A reload reports success from the timer below.
      if (
        activeApp &&
        activeApp?.id === runningApp?.id &&
        appStarted &&
        currentAction !== Action.Reload
      ) {
        notifyAppStatusChange(true);
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [activeApp, runningApp, appStarted]);

    // Apps started by the agent (board MCP): open their web UI + forward ports once running, like a manual run.
    const agentStartedAppIdRef = useRef<string | undefined>(undefined);
    useEffect(
      () =>
        onAgentStartedApp((appId) => {
          agentStartedAppIdRef.current = appId;
        }),
      [],
    );
    useEffect(() => {
      if (runningApp && runningApp.id === agentStartedAppIdRef.current) {
        agentStartedAppIdRef.current = undefined;
        openUIIfAvailable(runningApp);
      }
    }, [runningApp, openUIIfAvailable]);

    // Starting or reloading an App installs the Brick versions it uses that are
    // not on the board, also when it fails afterwards.
    const refreshBrickInstallStatus = useCallback((): void => {
      [
        BoardScopedQuery.BRICK_RELEASES,
        BoardScopedQuery.GET_BRICK_DETAILS,
        BoardScopedQuery.LIST_BRICKS,
        BoardScopedQuery.APP_BRICKS,
      ].forEach((query) => {
        void queryClient.invalidateQueries({ queryKey: [query] });
      });
    }, [queryClient]);

    //On startup success if called after start/stop actions succeeded.
    const onStartupSuccess = useCallback(
      async (param?: { isStopped: boolean }): Promise<void> => {
        if (param?.isStopped) {
          sendCurrentAction({
            type: 'ACTION_SUCCEEDED',
          });
          if (activeApp?.id) {
            setStyleToSource(
              activeApp.id,
              CONSOLE_SOURCE_KEYS.STARTUP,
              'success',
            );
          }
          sendAppLabNotification({
            message: `${activeApp?.name ?? ''} has been stopped`,
            variant: 'success',
          });
        } else {
          actionStreamEndedAtRef.current = Date.now();
          void queryClient.invalidateQueries({
            queryKey: [BoardScopedQuery.LIST_MY_APPS],
          });
          setAppStarted(true);
          refreshBrickInstallStatus();
        }
      },
      [
        sendCurrentAction,
        activeApp?.id,
        activeApp?.name,
        setStyleToSource,
        queryClient,
        refreshBrickInstallStatus,
      ],
    );

    //On startup success if called after start/stop actions fail.
    const onStartupError = useCallback(
      (data?: ErrorData): void => {
        //The ref is needed for the same reason described above `activeAppRef`:
        //this handler is handed to the SSE stream when the action starts, so
        //reading the `activeApp` state here would see the value it had before
        //the action set it (empty console on the first run/stop of a session).
        const erroredApp = activeAppRef.current;
        const erroredAppId = erroredApp?.id;
        if (erroredAppId) {
          appendData(
            erroredAppId,
            CONSOLE_SOURCE_KEYS.STARTUP,
            data,
            undefined,
          );
          setStyleToSource(erroredAppId, CONSOLE_SOURCE_KEYS.STARTUP, 'error');
        }

        //A release is prepared as a whole: its missing model is part of the
        //preparation, so it must not open the model dialog below.
        if (
          data?.code === NOT_PREPARED_ERROR_CODE &&
          erroredApp?.release &&
          erroredAppId
        ) {
          openPreparationDialog(erroredAppId, erroredApp.name ?? '', () =>
            runActionRef.current?.(erroredApp),
          );
          sendCurrentAction({ type: 'ACTION_FAILED' });
          return;
        }

        //Detect "missing AI model" failures so we can prompt the user to
        //select/download the model required by the offending brick.
        const missingModelMatch = data?.message?.match(
          /model "([^"]+)" for brick "([^"]+)" (?:not found|is not installed)/,
        );
        if (missingModelMatch) {
          openAiModelRequired({
            modelId: missingModelMatch[1],
            brickId: missingModelMatch[2],
          });
        }

        sendCurrentAction({
          type: 'ACTION_FAILED',
        });
      },
      [
        appendData,
        openAiModelRequired,
        openPreparationDialog,
        sendCurrentAction,
        setStyleToSource,
      ],
    );

    const onStartAppError = useCallback(
      (data?: ErrorData): void => {
        refreshBrickInstallStatus();
        onStartupError(data);
      },
      [onStartupError, refreshBrickInstallStatus],
    );

    const startAppOnMessage = useCallback(
      (message: MessageData): void => {
        if (activeAppRef.current?.id) {
          appendData(
            activeAppRef.current.id,
            CONSOLE_SOURCE_KEYS.STARTUP,
            message,
            true,
          );
        }
      },
      [appendData],
    );

    const {
      connect: startAppStream,
      abort: startAppAbort,
      progress: startAppProgress,
    } = useAppSSE({
      appSSE: startApp,
      onMessage: startAppOnMessage,
      onSuccess: onStartupSuccess,
      onError: onStartAppError,
    });

    //On stop app success we need to check if there was another app stopping, if that's the case we swap apps.
    const onStopAppSuccess = useCallback((): void => {
      if (isSwapping && activeApp?.id) {
        //Swap application flow
        sendCurrentAction({
          type: 'ACTION_REQUESTED',
          payload: {
            currentAction: Action.Run,
          },
        });
        startAppStream(activeApp.id);
      } else {
        onStartupSuccess({ isStopped: true });
        setActiveApp(undefined);
      }

      setIsSwapping(false);
    }, [
      activeApp,
      isSwapping,
      onStartupSuccess,
      sendCurrentAction,
      startAppStream,
    ]);

    const stopAppOnMessage = useCallback(
      (message: MessageData): void => {
        if (activeAppRef.current?.id && !isSwapping) {
          appendData(
            activeAppRef.current.id,
            CONSOLE_SOURCE_KEYS.STARTUP,
            message,
            true,
          );
        }
      },
      [appendData, isSwapping],
    );

    const {
      connect: stopAppStream,
      abort: stopAppAbort,
      progress: stopAppProgress,
    } = useAppSSE({
      appSSE: stopApp,
      onMessage: stopAppOnMessage,
      onSuccess: onStopAppSuccess,
      onError: onStartupError,
    });

    // Set when the daemon has no restart endpoint, which means the board needs an update.
    const reloadUnsupportedRef = useRef(false);
    const restartAppSSE: AppSSEWithId = useCallback(
      (id, handlers, abortController) => {
        reloadUnsupportedRef.current = false;
        return restartApp(
          id,
          {
            ...handlers,
            onerror: (error) => {
              reloadUnsupportedRef.current = isUnsupportedEndpointError(
                error,
                RESTART_MISSING_STATUSES,
              );
              return handlers.onerror?.(error);
            },
          },
          abortController,
        );
      },
      [],
    );

    const onReloadError = useCallback(
      (data?: ErrorData): void => {
        if (reloadUnsupportedRef.current) {
          // The board is not in an error state, so the header shows no "Failed".
          sendCurrentAction({ type: 'RESET' });
          sendAppLabNotification({
            message: formatMessage(messages.reloadNeedsBoardUpdate),
            variant: 'info',
            actions: [
              {
                text: formatMessage(messages.updateBoard),
                onClick: () => navigate({ to: '/settings' }),
              },
            ],
          });
          return;
        }
        sendAppLabNotification({
          message: formatMessage(messages.appReloadFailed, {
            appName: activeAppRef.current?.name ?? '',
          }),
          variant: 'error',
        });
        refreshBrickInstallStatus();
        onStartupError(data);
      },
      [
        formatMessage,
        navigate,
        onStartupError,
        refreshBrickInstallStatus,
        sendCurrentAction,
      ],
    );

    const reloadAwaitsStatus =
      appStarted &&
      currentAction === Action.Reload &&
      currentActionStatus === ActionStatus.Pending &&
      appsFetchedAfterStream;

    useEffect(() => {
      if (!reloadAwaitsStatus || activeAppStatus !== 'running') return;
      const timer = setTimeout(
        () => notifyAppStatusChange(true),
        RELOAD_SETTLE_MS,
      );
      return () => clearTimeout(timer);
    }, [activeAppStatus, notifyAppStatusChange, reloadAwaitsStatus]);

    // An App that ends stopped is neither running nor failed, so no other effect ends
    // its reload.
    useEffect(() => {
      if (reloadAwaitsStatus && activeAppStatus === 'stopped') {
        notifyAppStatusChange(false);
      }
    }, [activeAppStatus, notifyAppStatusChange, reloadAwaitsStatus]);

    const {
      connect: reloadAppStream,
      abort: reloadAppAbort,
      progress: reloadAppProgress,
    } = useAppSSE({
      appSSE: restartAppSSE,
      onMessage: startAppOnMessage,
      onSuccess: onStartupSuccess,
      onError: onReloadError,
    });

    const resetStreams = useCallback((): void => {
      startAppAbort();
      stopAppAbort();
      reloadAppAbort();
    }, [reloadAppAbort, startAppAbort, stopAppAbort]);

    const cleanUp = useCallback((): void => {
      resetStreams();
      sendCurrentAction({ type: 'RESET' });

      resetAllSources();

      setActiveApp(undefined);
    }, [resetAllSources, resetStreams, sendCurrentAction]);

    const runAction = useCallback(
      async (
        app: AppDetailedInfo,
        displaySwapDialog?: (e: boolean) => void,
      ): Promise<void> => {
        setAppStarted(false);
        actionStreamEndedAtRef.current = undefined;
        cleanUp();

        if (displaySwapDialog) {
          if (runningApp && runningApp.id !== app.id) {
            displaySwapDialog(true);
            return;
          }
        }

        //Run action start
        setActiveApp(app);
        activeAppRef.current = app;

        addConsoleSource(app.id, CONSOLE_SOURCE_KEYS.STARTUP);
        startAppStream(app.id);

        sendCurrentAction({
          type: 'ACTION_REQUESTED',
          payload: {
            currentAction: Action.Run,
          },
        });
      },
      [
        addConsoleSource,
        cleanUp,
        runningApp,
        sendCurrentAction,
        startAppStream,
      ],
    );

    useEffect(() => {
      runActionRef.current = runAction;
    }, [runAction]);

    const stopAction = useCallback(
      async (app: AppDetailedInfo) => {
        setAppStarted(false);
        notifyAppStatusChange.cancel();
        addConsoleSource(app.id, CONSOLE_SOURCE_KEYS.STARTUP);

        if (!activeApp?.id) {
          setActiveApp(app);
          activeAppRef.current = app;
        }

        // Stopping while a reload runs ends the reload.
        const isReloading =
          currentAction === Action.Reload &&
          currentActionStatus === ActionStatus.Pending;
        if (isReloading) {
          reloadAppAbort();
        }

        // Aborting the previous action. Once its stream has ended (`appStarted`), the daemon
        // has started the App, so only a stop request stops it.
        if (
          currentActionStatus === ActionStatus.Pending &&
          app.status !== 'running' &&
          !appStarted
        ) {
          startAppAbort();
          sendCurrentAction({
            type: 'ACTION_SUCCEEDED',
            payload: {
              currentAction: Action.Stop,
            },
          });
          return;
        }

        sendCurrentAction({
          type: 'ACTION_REQUESTED',
          payload: {
            currentAction: Action.Stop,
          },
        });

        stopAppStream(app.id);
      },
      [
        addConsoleSource,
        activeApp?.id,
        appStarted,
        currentAction,
        currentActionStatus,
        notifyAppStatusChange,
        reloadAppAbort,
        sendCurrentAction,
        stopAppStream,
        startAppAbort,
      ],
    );

    const swapAction = useCallback(
      async (app: AppDetailedInfo): Promise<void> => {
        setAppStarted(false);
        if (!runningApp?.id || !app.id) return;

        startAppAbort();
        resetConsoleSources(runningApp.id, []);
        resetConsoleSources(app.id, []);

        addConsoleSource(app.id, CONSOLE_SOURCE_KEYS.STARTUP);

        setActiveApp(app);
        activeAppRef.current = app;
        sendCurrentAction({
          type: 'ACTION_REQUESTED',
          payload: {
            currentAction: Action.Stop,
          },
        });

        setIsSwapping(true);
        stopAppStream(runningApp?.id);
      },
      [
        addConsoleSource,
        resetConsoleSources,
        runningApp,
        sendCurrentAction,
        startAppAbort,
        stopAppStream,
      ],
    );

    const reloadAction = useCallback(
      (app: AppDetailedInfo): void => {
        setAppStarted(false);
        actionStreamEndedAtRef.current = undefined;
        setActiveApp(app);
        activeAppRef.current = app;

        // The console keeps what it shows: the reload output follows it.
        addConsoleSource(app.id, CONSOLE_SOURCE_KEYS.STARTUP);
        reloadStartedAtRef.current = Date.now();
        writeReloadLine(
          app.id,
          formatMessage(messages.reloadStarted, { appName: app.name ?? '' }),
        );

        sendCurrentAction({
          type: 'ACTION_REQUESTED',
          payload: { currentAction: Action.Reload },
        });
        reloadAppStream(app.id);
      },
      [
        addConsoleSource,
        formatMessage,
        reloadAppStream,
        sendCurrentAction,
        writeReloadLine,
      ],
    );

    const resetCurrentAction = useCallback((): void => {
      sendCurrentAction({ type: 'RESET' });
    }, [sendCurrentAction]);

    const appsStatus = useMemo(
      () => ({
        defaultApp,
        runningApp,
        activeApp,
        failedApp,
      }),
      [activeApp, defaultApp, failedApp, runningApp],
    );

    const runtimeActions = useMemo(
      () => ({
        runAction,
        stopAction,
        swapAction,
        reloadAction,
        resetCurrentAction,
        currentAction,
        currentActionStatus,
        progress: stopAppProgress || startAppProgress || reloadAppProgress,
      }),
      [
        currentAction,
        currentActionStatus,
        reloadAction,
        reloadAppProgress,
        resetCurrentAction,
        runAction,
        startAppProgress,
        stopAction,
        stopAppProgress,
        swapAction,
      ],
    );

    const consoleState = useMemo(
      () => ({
        consoleSources,
        consoleTabs,
        activeConsoleTab,
        setActiveConsoleTab,
        appendData,
        addConsoleSource,
        resetConsoleSources,
      }),
      [
        activeConsoleTab,
        addConsoleSource,
        appendData,
        consoleSources,
        consoleTabs,
        resetConsoleSources,
        setActiveConsoleTab,
      ],
    );

    const aiModelRequired = useMemo(
      () => ({
        state: aiModelRequiredDialog,
        open: openAiModelRequired,
        close: closeAiModelRequired,
      }),
      [aiModelRequiredDialog, closeAiModelRequired, openAiModelRequired],
    );

    return useMemo(
      () => ({
        appsStatus,
        runtimeActions,
        consoleState,
        aiModelRequired,
      }),
      [aiModelRequired, appsStatus, consoleState, runtimeActions],
    );
  };
