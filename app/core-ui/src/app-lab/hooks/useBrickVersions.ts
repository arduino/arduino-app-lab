import {
  AppBrickVersion,
  BrickRelease,
  getAppBrickVersion,
  getBrickReleases,
  installBrickVersion,
  isBrickInUseError,
  isBrickVersionsAvailable,
  setAppBrickVersion,
  uninstallBrick,
  uninstallBrickVersion,
} from '@cloud-editor-mono/domain/src/services/services-by-app/app-lab';
import {
  AppBrickListItem,
  BRICK_NOT_INSTALLED,
  BrickListItem,
  isIndexBrick,
  isLocalBrick,
} from '@cloud-editor-mono/infrastructure';
import {
  AppBrickVersionInfo,
  BrickVersionRow,
  BrickVersionsState,
  InstallBrick,
  useI18n,
} from '@cloud-editor-mono/ui-components/lib/components-by-app/app-lab';
import { useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useContext, useMemo, useState } from 'react';

import { BoardScopedQuery } from '../boardScopedQuery';
import { sendAppLabNotification } from '../features/notifications';
import { BoardConfigurationContext } from '../providers/board-configuration/boardConfigurationContext';
import { messages } from './messages';

export interface UseBrickVersionsParams {
  brickId: string;
  brickName?: string;
  // false: no versions state at all, e.g. an App's custom Brick.
  enabled: boolean;
  // false: a built-in or local Brick, which has no versions (isIndexBrick).
  hasReleases: boolean;
  // The editor: the open App, when it uses the Brick.
  app?: { id: string; name: string; isReadOnly: boolean };
  // The App running on the board. The 409 for a Brick in use names the App
  // only by its path on the board, which does not give the App id.
  runningApp?: { name: string; open: () => void };
}

export interface UseBrickVersions {
  versions?: BrickVersionsState;
  // undefined until the releases load.
  isInstalled?: boolean;
}

const appNames = (apps: NonNullable<BrickRelease['usedBy']>): string[] =>
  apps.flatMap((app) => (app.name ? [app.name] : []));

// The version an App on Latest runs: the newest one on the board, else the
// newest release, which the CLI installs when the App starts. The CLI lists
// the releases from the newest.
export const getLatestRelease = (
  releases: BrickRelease[],
): BrickRelease | undefined =>
  releases.find((release) => release.installed) ?? releases[0];

export const toBrickVersionRows = (
  releases: BrickRelease[],
): BrickVersionRow[] => {
  const latest = getLatestRelease(releases);
  return releases.map((release) => {
    const row: BrickVersionRow = {
      version: release.version,
      sizeBytes: release.sizeBytes,
      isInstalled: release.installed,
      isLatest: release === latest,
      isOrphan: !!release.orphan,
    };
    if (!release.usedBy) {
      return row;
    }
    const usedByLatest = release.usedByLatest ?? [];
    const latestIds = new Set(usedByLatest.map((app) => app.id));
    const pinned = release.usedBy.filter((app) => !latestIds.has(app.id));
    return {
      ...row,
      pinnedBy: appNames(pinned),
      usedByLatest: appNames(usedByLatest),
      usedByAppCount: pinned.length + usedByLatest.length,
    };
  });
};

export const useBrickVersions = ({
  brickId,
  brickName: brickNameParam,
  enabled,
  hasReleases,
  app,
  runningApp,
}: UseBrickVersionsParams): UseBrickVersions => {
  const { formatMessage } = useI18n();
  const queryClient = useQueryClient();
  const { boardName } = useContext(BoardConfigurationContext);
  const isAvailable = enabled && !!brickId && isBrickVersionsAvailable();
  const brickName = brickNameParam || brickId;
  const appId = app?.id;
  const appName = app?.name ?? '';
  const [pendingVersions, setPendingVersions] = useState<string[]>([]);

  const { data: releases, isLoading } = useQuery({
    queryKey: [BoardScopedQuery.BRICK_RELEASES, brickId],
    queryFn: () => getBrickReleases(brickId),
    enabled: isAvailable && hasReleases,
  });

  const { data: appVersion } = useQuery({
    queryKey: [BoardScopedQuery.APP_BRICK_VERSION, appId, brickId],
    queryFn: () => getAppBrickVersion(appId ?? '', brickId),
    enabled: isAvailable && hasReleases && !!appId,
  });

  const rows = useMemo(
    () => (releases ? toBrickVersionRows(releases) : []),
    [releases],
  );

  const refreshReleases = useCallback(
    (): Promise<void> =>
      queryClient.invalidateQueries({
        queryKey: [BoardScopedQuery.BRICK_RELEASES, brickId],
      }),
    [brickId, queryClient],
  );

  const refreshAppVersion = useCallback(
    (): Promise<void> =>
      queryClient.invalidateQueries({
        queryKey: [BoardScopedQuery.APP_BRICK_VERSION],
      }),
    [queryClient],
  );

  const refreshBrickStatus = useCallback(async (): Promise<void> => {
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: [BoardScopedQuery.GET_BRICK_DETAILS, brickId],
      }),
      queryClient.invalidateQueries({
        queryKey: [BoardScopedQuery.LIST_BRICKS],
      }),
      // The editor's Bricks panel takes an App Brick's status from here.
      queryClient.invalidateQueries({
        queryKey: [BoardScopedQuery.APP_BRICKS],
      }),
    ]);
  }, [brickId, queryClient]);

  const refresh = useCallback(async (): Promise<void> => {
    await Promise.all([
      refreshAppVersion(),
      refreshReleases(),
      refreshBrickStatus(),
    ]);
  }, [refreshAppVersion, refreshReleases, refreshBrickStatus]);

  const withPending = useCallback(
    async <T>(version: string, run: () => Promise<T>): Promise<T> => {
      setPendingVersions((prev) => [...prev, version]);
      try {
        return await run();
      } finally {
        setPendingVersions((prev) => prev.filter((v) => v !== version));
      }
    },
    [],
  );

  const install = useCallback(
    async (version: string): Promise<void> => {
      // The version stays pending until the refetched rows mark it installed;
      // otherwise its row shows Install again in between.
      await withPending(version, async () => {
        try {
          await installBrickVersion(brickId, version);
        } catch (error) {
          sendAppLabNotification({
            message: formatMessage(messages.brickVersionInstallFailed, {
              brickName,
              version,
            }),
            variant: 'error',
          });
          throw error;
        }
        const brickStatusRefreshed = Promise.all([
          refreshAppVersion(),
          refreshBrickStatus(),
        ]);
        // The row turns installed when the releases refetch ends; the toast
        // goes out with it and does not wait for the other refetches.
        await refreshReleases();
        sendAppLabNotification({
          message: formatMessage(messages.brickVersionInstalled, {
            brickName,
            version,
          }),
          variant: 'success',
        });
        await brickStatusRefreshed;
      });
    },
    [
      brickId,
      brickName,
      formatMessage,
      refreshAppVersion,
      refreshBrickStatus,
      refreshReleases,
      withPending,
    ],
  );

  const notifyBrickUninstalled = useCallback((): void => {
    sendAppLabNotification({
      message: boardName
        ? formatMessage(messages.brickUninstalled, { brickName, boardName })
        : formatMessage(messages.brickUninstalledNoBoard, { brickName }),
      variant: 'success',
    });
  }, [boardName, brickName, formatMessage]);

  // Nothing was removed. A 409 has the in-use text and Go to App; any other
  // failure has `failedMessage`. On a 409 the uninstall actions resolve, so
  // the dialog closes and leaves the snackbar. Other failures reject, and the
  // dialog stays open.
  const notifyUninstallFailed = useCallback(
    (
      error: unknown,
      failedMessage: typeof messages[keyof typeof messages],
      values: Record<string, string>,
    ): void => {
      if (!isBrickInUseError(error)) {
        sendAppLabNotification({
          message: formatMessage(failedMessage, values),
          variant: 'error',
        });
        return;
      }
      if (!runningApp) {
        sendAppLabNotification({
          message: formatMessage(messages.brickInUse, { brickName }),
          variant: 'error',
        });
        return;
      }
      sendAppLabNotification({
        message: formatMessage(messages.brickInUseByApp, {
          brickName,
          appName: runningApp.name,
        }),
        variant: 'error',
        duration: 10000,
        actions: [
          {
            text: formatMessage(messages.brickInUseGoToApp),
            onClick: ({ dismiss }): void => {
              dismiss();
              runningApp.open();
            },
          },
        ],
      });
    },
    [brickName, formatMessage, runningApp],
  );

  const uninstall = useCallback(
    async (version: string): Promise<void> => {
      const isLast =
        rows.filter((row) => row.isInstalled).length === 1 &&
        rows.some((row) => row.version === version && row.isInstalled);
      try {
        await uninstallBrickVersion(brickId, version);
      } catch (error) {
        notifyUninstallFailed(error, messages.brickVersionUninstallFailed, {
          brickName,
          version,
        });
        if (isBrickInUseError(error)) {
          return;
        }
        throw error;
      }
      await refresh();
      if (isLast) {
        notifyBrickUninstalled();
        return;
      }
      sendAppLabNotification({
        message: formatMessage(messages.brickVersionUninstalled, {
          brickName,
          version,
        }),
        variant: 'success',
      });
    },
    [
      brickId,
      brickName,
      formatMessage,
      notifyBrickUninstalled,
      notifyUninstallFailed,
      refresh,
      rows,
    ],
  );

  const runUninstallBrick = useCallback(
    async (versions?: string[]): Promise<void> => {
      let failed: string[];
      try {
        ({ failed } = await uninstallBrick(brickId, versions));
      } catch (error) {
        notifyUninstallFailed(error, messages.brickUninstallFailed, {
          brickName,
        });
        if (isBrickInUseError(error)) {
          return;
        }
        throw error;
      }
      await refresh();
      if (failed.length === 0) {
        notifyBrickUninstalled();
        return;
      }
      sendAppLabNotification({
        message: formatMessage(messages.brickUninstallPartial, {
          brickName,
          versions: failed.join(', '),
          count: failed.length,
        }),
        variant: 'warning',
        duration: 10000,
        actions: [
          {
            text: formatMessage(messages.brickVersionsTryAgain),
            onClick: ({ dismiss }): void => {
              dismiss();
              runUninstallBrick(failed).catch(() => undefined);
            },
          },
        ],
      });
    },
    [
      brickId,
      brickName,
      formatMessage,
      notifyBrickUninstalled,
      notifyUninstallFailed,
      refresh,
    ],
  );

  const uninstallWholeBrick = useCallback(
    (): Promise<void> => runUninstallBrick(),
    [runUninstallBrick],
  );

  const setVersion = useCallback(
    async (choice: AppBrickVersion): Promise<void> => {
      if (!appId) {
        return;
      }
      // Refresh also on failure: in Install and pin the install has
      // already changed the board.
      try {
        await setAppBrickVersion(appId, brickId, choice);
      } finally {
        // The dialog closes when this resolves. Only the "Pinned" tag and the
        // row's installed state need to be current by then.
        void refreshBrickStatus();
        await Promise.all([refreshAppVersion(), refreshReleases()]);
      }
    },
    [appId, brickId, refreshAppVersion, refreshBrickStatus, refreshReleases],
  );

  const pin = useCallback(
    async (version: string): Promise<void> => {
      const row = rows.find((r) => r.version === version);
      try {
        if (row && !row.isInstalled) {
          // Pending until setVersion has refetched the rows, for the same
          // reason as in install.
          await withPending(version, async () => {
            await installBrickVersion(brickId, version);
            await setVersion({ mode: 'pinned', version });
          });
        } else {
          await setVersion({ mode: 'pinned', version });
        }
      } catch (error) {
        sendAppLabNotification({
          message: formatMessage(messages.brickVersionPinFailed, {
            brickName,
            version,
            appName,
          }),
          variant: 'error',
        });
        throw error;
      }
      sendAppLabNotification({
        message: formatMessage(messages.brickVersionPinned, {
          brickName,
          version,
          appName,
        }),
        variant: 'success',
      });
    },
    [appName, brickId, brickName, formatMessage, rows, setVersion, withPending],
  );

  const selectLatest = useCallback(async (): Promise<void> => {
    try {
      await setVersion({ mode: 'latest' });
    } catch (error) {
      sendAppLabNotification({
        message: formatMessage(messages.brickUsesLatestFailed, { appName }),
        variant: 'error',
      });
      throw error;
    }
    sendAppLabNotification({
      message: formatMessage(messages.brickUsesLatest, { appName }),
      variant: 'success',
    });
  }, [appName, formatMessage, setVersion]);

  const appState = useMemo<BrickVersionsState['app']>(() => {
    if (!app || !hasReleases) {
      return undefined;
    }
    const choice = appVersion ?? { mode: 'latest' as const };
    return {
      appName: app.name,
      isReadOnly: app.isReadOnly,
      choice,
      usedVersion:
        choice.mode === 'pinned'
          ? choice.version
          : rows.find((row) => row.isLatest)?.version,
      pin,
      selectLatest,
    };
  }, [app, appVersion, hasReleases, pin, rows, selectLatest]);

  const versions = useMemo<BrickVersionsState | undefined>(
    () =>
      isAvailable
        ? {
            hasReleases,
            rows,
            isLoading,
            boardName: boardName || undefined,
            pendingVersions,
            install,
            uninstall,
            // The CLI uninstalls third-party Bricks only.
            uninstallBrick: hasReleases ? uninstallWholeBrick : undefined,
            app: appState,
          }
        : undefined,
    [
      appState,
      boardName,
      hasReleases,
      install,
      isAvailable,
      isLoading,
      pendingVersions,
      rows,
      uninstall,
      uninstallWholeBrick,
    ],
  );

  return {
    versions,
    // A Brick with no releases: undefined, the Brick details carry the status.
    isInstalled:
      isAvailable && hasReleases && releases
        ? releases.some((release) => release.installed)
        : undefined,
  };
};

// The Files Bricks group: the version each Brick of the App uses, whether it
// is on the board, and whether its author removed it. A Brick with no releases
// gets no version, and its status from the Bricks list. undefined without a
// versions API.
export const useAppBrickVersions = (
  appId: string | undefined,
  appBricks: AppBrickListItem[] | undefined,
  bricks: BrickListItem[] | undefined,
): Record<string, AppBrickVersionInfo> | undefined => {
  const isAvailable = !!appId && isBrickVersionsAvailable();
  const brickIds = useMemo(
    () =>
      isAvailable
        ? (appBricks ?? []).flatMap((brick) =>
            brick.id && isIndexBrick(brick) ? [brick.id] : [],
          )
        : [],
    [appBricks, isAvailable],
  );
  const releases = useQueries({
    queries: brickIds.map((brickId) => ({
      queryKey: [BoardScopedQuery.BRICK_RELEASES, brickId],
      queryFn: () => getBrickReleases(brickId),
    })),
  });
  const choices = useQueries({
    queries: brickIds.map((brickId) => ({
      queryKey: [BoardScopedQuery.APP_BRICK_VERSION, appId, brickId],
      queryFn: () => getAppBrickVersion(appId ?? '', brickId),
    })),
  });

  if (!isAvailable) {
    return undefined;
  }
  const result: Record<string, AppBrickVersionInfo> = {};
  (appBricks ?? []).forEach((appBrick) => {
    if (!appBrick.id || isLocalBrick(appBrick) || isIndexBrick(appBrick)) {
      return;
    }
    const status = bricks?.find((brick) => brick.id === appBrick.id)?.status;
    if (status) {
      result[appBrick.id] = { isInstalled: status !== BRICK_NOT_INSTALLED };
    }
  });
  brickIds.forEach((brickId, index) => {
    const brickReleases = releases[index]?.data;
    const choice = choices[index]?.data;
    if (!brickReleases || !choice || brickReleases.length === 0) {
      return;
    }
    const version =
      choice.mode === 'pinned'
        ? choice.version
        : getLatestRelease(brickReleases)?.version;
    if (!version) {
      return;
    }
    const release = brickReleases.find((r) => r.version === version);
    const isBrickRemoved = !!bricks?.find((brick) => brick.id === brickId)
      ?.orphan;
    result[brickId] = {
      version,
      isInstalled: !!release?.installed,
      isOrphan: !isBrickRemoved && !!release?.orphan,
    };
  });
  return result;
};

// Installs one version of a Brick and refetches what shows its status.
// undefined without a versions API: release builds have no install.
export const useInstallBrick = (): InstallBrick | undefined => {
  const queryClient = useQueryClient();
  const installBrick = useCallback<InstallBrick>(
    async (brickId, version, options) => {
      await installBrickVersion(brickId, version, options);
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: [BoardScopedQuery.BRICK_RELEASES, brickId],
        }),
        queryClient.invalidateQueries({
          queryKey: [BoardScopedQuery.GET_BRICK_DETAILS, brickId],
        }),
        queryClient.invalidateQueries({
          queryKey: [BoardScopedQuery.LIST_BRICKS],
        }),
        queryClient.invalidateQueries({
          queryKey: [BoardScopedQuery.APP_BRICKS],
        }),
      ]);
    },
    [queryClient],
  );
  return isBrickVersionsAvailable() ? installBrick : undefined;
};
