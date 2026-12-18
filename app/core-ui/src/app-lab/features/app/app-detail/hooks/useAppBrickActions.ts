import {
  getBrickDetails,
  openLinkExternal,
} from '@cloud-editor-mono/domain/src/services/services-by-app/app-lab';
import {
  AppBrickListItem,
  BRICK_NOT_INSTALLED,
  BrickListItem,
  isIndexBrick,
} from '@cloud-editor-mono/infrastructure';
import {
  AddAppBrick,
  AppBrickActions,
  BrickDownload,
  DeleteAppBrickDialogLogic,
  InstallBrick,
  InstallBrickDialogBrick,
  InstallBrickDialogLogic,
  SendAppLabNotification,
  useI18n,
} from '@cloud-editor-mono/ui-components/lib/components-by-app/app-lab';
import { useCallback, useRef, useState } from 'react';

import { messages } from '../messages';

const BRICK_REGISTRY_README_URL =
  'https://github.com/arduino/arduino-brick-registry';

type CustomBrickDialogLogic = AppBrickActions['createAppBrickDialogLogic'];

interface UseAppBrickActionsParams {
  appId: string;
  appName?: string;
  appBricks: AppBrickListItem[] | undefined;
  // The Bricks list, for the status that decides whether Add installs first.
  bricks?: BrickListItem[];
  // Missing: Add never installs a Brick first.
  installBrick?: InstallBrick;
  addAppCustomBrick: (
    appId: string,
    params: {
      name: string;
      description?: string;
    },
  ) => Promise<{ id: string } | undefined>;
  sendAppLabNotification: SendAppLabNotification;

  addAppBrick: AddAppBrick;

  deleteAppBrick(brickId: string): Promise<boolean>;

  renameAppCustomBrick(
    brickId: string,
    params: { name: string },
  ): Promise<boolean>;
}

type UseAppBrickActions = (params: UseAppBrickActionsParams) => AppBrickActions;

export const useAppBrickActions: UseAppBrickActions = function (
  params: UseAppBrickActionsParams,
): ReturnType<UseAppBrickActions> {
  const {
    appId,
    appName,
    appBricks,
    bricks,
    installBrick,
    addAppBrick,
    deleteAppBrick,
    addAppCustomBrick,
    renameAppCustomBrick,
    sendAppLabNotification,
  } = params;

  const [pendingBrickIds, setPendingBrickIds] = useState<string[]>([]);
  const [configuringBrickId, setConfiguringBrickId] = useState<string>();
  const closeBrickConfiguration = useCallback(
    (): void => setConfiguringBrickId(undefined),
    [],
  );
  const [deleteAppBrickDialogOpen, setDeleteAppBrickDialogOpen] =
    useState(false);
  const [deletingAppBrick, setDeletingAppBrick] =
    useState<AppBrickListItem | null>(null);
  const [createAppBrickDialogOpen, setCreateAppAppBrickDialogOpen] =
    useState(false);
  const [renameAppBrickDialogOpen, setRenameAppAppBrickDialogOpen] =
    useState(false);
  const [renamingAppBrick, setRenamingAppBrick] =
    useState<AppBrickListItem | null>(null);

  const { formatMessage } = useI18n();

  const useCreateAppBrickDialogLogic =
    (): ReturnType<CustomBrickDialogLogic> => {
      return {
        open: createAppBrickDialogOpen,
        onOpenChange: setCreateAppAppBrickDialogOpen,
        confirmAction: async (name): Promise<boolean> => {
          if (!createAppBrickDialogOpen) {
            return Promise.resolve(false);
          }
          const trimmedName = name.trim();

          // Check if a brick with this name already exists
          const brickExists = appBricks?.some(
            (brick) => brick.name?.toLowerCase() === trimmedName.toLowerCase(),
          );

          if (brickExists) {
            sendAppLabNotification({
              message: formatMessage(messages.failedAddBrick),
              variant: 'warning',
            });
            return Promise.resolve(false);
          }

          const result = await addAppCustomBrick(appId, {
            name: trimmedName,
            description: trimmedName,
          });
          if (!result) {
            setCreateAppAppBrickDialogOpen(false);
          }
          return result
            ? addAppBrick(result.id, undefined, true)
            : Promise.resolve(false);
        },
      };
    };

  const createAppBrickDialogLogic = useCallback(useCreateAppBrickDialogLogic, [
    createAppBrickDialogOpen,
    addAppCustomBrick,
    appId,
    addAppBrick,
    appBricks,
    formatMessage,
    sendAppLabNotification,
  ]);

  const openCreateAppBrickDialog = useCallback(() => {
    setCreateAppAppBrickDialogOpen(true);
  }, []);

  const [downloads, setDownloads] = useState<BrickDownload[]>([]);
  const downloadControllers = useRef(new Map<string, AbortController>());
  const [installDialogBrick, setInstallDialogBrick] =
    useState<InstallBrickDialogBrick | null>(null);
  const [installDialogOpen, setInstallDialogOpen] = useState(false);
  // Ids whose dialog is loading its details, so a second Add does nothing.
  const openingDialogIds = useRef(new Set<string>());

  const addToApp = useCallback(
    async (
      brickId: string,
      installedVersion?: string,
      onAdded?: () => void,
    ): Promise<void> => {
      try {
        const success = await addAppBrick(
          brickId,
          undefined,
          false,
          installedVersion,
        );
        if (!success) {
          return;
        }
        onAdded?.();
        // The Brick is already added if loading its configuration fails.
        try {
          const details = await getBrickDetails(brickId);
          if (details.config_variables?.some((variable) => variable.required)) {
            setConfiguringBrickId(brickId);
          }
        } catch (error) {
          console.error(error);
        }
      } catch (error) {
        console.error(error);
        sendAppLabNotification({
          message: formatMessage(messages.failedAddBrick),
          variant: 'error',
        });
      }
    },
    [addAppBrick, sendAppLabNotification, formatMessage],
  );

  const installAndAdd = useCallback(
    async (brick: InstallBrickDialogBrick): Promise<void> => {
      if (!installBrick || downloadControllers.current.has(brick.id)) {
        return;
      }
      const controller = new AbortController();
      downloadControllers.current.set(brick.id, controller);
      setDownloads((current) => [...current, { brick }]);
      const finish = (): void => {
        downloadControllers.current.delete(brick.id);
        setDownloads((current) =>
          current.filter((download) => download.brick.id !== brick.id),
        );
      };
      // No version known: the CLI installs the latest release.
      const version = brick.version || undefined;
      try {
        await installBrick(brick.id, version, {
          signal: controller.signal,
          onProgress: (progress) =>
            setDownloads((current) =>
              current.map((download) =>
                download.brick.id === brick.id
                  ? { ...download, progress }
                  : download,
              ),
            ),
        });
      } catch (error) {
        finish();
        if (controller.signal.aborted) {
          return;
        }
        console.error(error);
        sendAppLabNotification({
          message: version
            ? formatMessage(messages.brickInstallFailed, {
                brickName: brick.name,
                version,
              })
            : formatMessage(messages.brickInstallFailedNoVersion, {
                brickName: brick.name,
              }),
          variant: 'error',
          duration: 10000,
          actions: [
            {
              text: formatMessage(messages.brickInstallRetry),
              onClick: ({ dismiss }): void => {
                dismiss();
                void installAndAdd(brick);
              },
            },
          ],
        });
        return;
      }
      // The row keeps "Downloading…" until the Brick moves to Added, and the
      // toast closes with the "added" snackbar, before the configuration check.
      try {
        await addToApp(brick.id, version, finish);
      } finally {
        finish();
      }
    },
    [installBrick, addToApp, sendAppLabNotification, formatMessage],
  );

  const stopDownload = useCallback((brickId: string): void => {
    downloadControllers.current.get(brickId)?.abort();
  }, []);

  const openInstallDialog = useCallback(
    async (brick: BrickListItem & { id: string }): Promise<void> => {
      if (openingDialogIds.current.has(brick.id)) {
        return;
      }
      openingDialogIds.current.add(brick.id);
      let license: string | undefined;
      try {
        license = (await getBrickDetails(brick.id)).license;
      } catch (error) {
        // The dialog works without the license.
        console.error(error);
      } finally {
        openingDialogIds.current.delete(brick.id);
      }
      setInstallDialogBrick({
        id: brick.id,
        name: brick.name || brick.id,
        version: brick.version ?? '',
        author: brick.author ?? '',
        license,
      });
      setInstallDialogOpen(true);
    },
    [],
  );

  const addBrick = useCallback(
    async (brickId: string): Promise<void> => {
      if (
        pendingBrickIds.includes(brickId) ||
        downloadControllers.current.has(brickId)
      ) {
        return;
      }
      const listBrick = bricks?.find((brick) => brick.id === brickId);
      if (installBrick && listBrick && needsInstall(listBrick)) {
        await openInstallDialog({ ...listBrick, id: brickId });
        return;
      }
      setPendingBrickIds((current) => [...current, brickId]);
      try {
        await addToApp(brickId);
      } finally {
        setPendingBrickIds((current) => current.filter((id) => id !== brickId));
      }
    },
    [addToApp, bricks, installBrick, openInstallDialog, pendingBrickIds],
  );

  const installBrickDialogLogic = useCallback(
    (): ReturnType<InstallBrickDialogLogic> => ({
      brick: installDialogBrick,
      open: installDialogOpen,
      onOpenChange: setInstallDialogOpen,
      confirmAction: (brick): void => {
        void installAndAdd(brick);
      },
      onOpenRegistryReadme: (): void => {
        openLinkExternal(BRICK_REGISTRY_README_URL);
      },
    }),
    [installDialogBrick, installDialogOpen, installAndAdd],
  );

  const useDeleteAppBrickDialogLogic =
    (): ReturnType<DeleteAppBrickDialogLogic> => {
      return {
        brick: deletingAppBrick,
        appName,
        isOnBoard:
          bricks?.find((brick) => brick.id === deletingAppBrick?.id)?.status !==
          BRICK_NOT_INSTALLED,
        open: deleteAppBrickDialogOpen,
        onOpenChange: setDeleteAppBrickDialogOpen,
        confirmAction: (brickId): Promise<boolean> => {
          if (!deleteAppBrickDialogOpen) {
            return Promise.resolve(false);
          }
          return deleteAppBrick(brickId);
        },
      };
    };

  const deleteAppBrickDialogLogic = useCallback(useDeleteAppBrickDialogLogic, [
    deletingAppBrick,
    appName,
    bricks,
    deleteAppBrickDialogOpen,
    setDeleteAppBrickDialogOpen,
    deleteAppBrick,
  ]);

  const openDeleteAppBrickDialog = useCallback((brick: AppBrickListItem) => {
    setDeletingAppBrick(brick);
    setDeleteAppBrickDialogOpen(true);
  }, []);

  const useRenameAppBrickDialogLogic =
    (): ReturnType<CustomBrickDialogLogic> => {
      return {
        open: renameAppBrickDialogOpen,
        onOpenChange: setRenameAppAppBrickDialogOpen,
        confirmAction: (name, brickId): Promise<boolean> => {
          if (!renameAppBrickDialogOpen) {
            return Promise.resolve(false);
          }
          return renameAppCustomBrick(brickId ?? '', { name });
        },
        isRename: true,
        brick: renamingAppBrick,
      };
    };

  const renameAppBrickDialogLogic = useCallback(useRenameAppBrickDialogLogic, [
    renameAppBrickDialogOpen,
    renamingAppBrick,
    renameAppCustomBrick,
  ]);

  const openRenameAppBrickDialog = useCallback((brick: AppBrickListItem) => {
    setRenamingAppBrick(brick);
    setRenameAppAppBrickDialogOpen(true);
  }, []);

  return {
    addBrick,
    pendingBrickIds,
    downloads,
    stopDownload,
    installBrickDialogLogic,
    configuringBrickId,
    closeBrickConfiguration,
    createAppBrickDialogLogic,
    openCreateAppBrickDialog,
    deleteAppBrickDialogLogic,
    openDeleteAppBrickDialog,
    renameAppBrickDialogLogic,
    openRenameAppBrickDialog,
  };
};

// Add on a Community Brick that is not on the board asks with the install
// dialog first. The CLI installs neither Arduino Bricks nor an App's own.
const needsInstall = (brick: BrickListItem): boolean =>
  brick.status === BRICK_NOT_INSTALLED && isIndexBrick(brick);
