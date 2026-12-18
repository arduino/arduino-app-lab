import {
  deleteAIModel,
  getAppBrickInstance,
  getAppBricks,
  getAppDetail,
  getBrickDetails,
  getBricks,
  getFileContent,
  openLinkExternal,
  updateAppBrick,
} from '@cloud-editor-mono/domain/src/services/services-by-app/app-lab';
import {
  AiFramework,
  AIModelItem,
  AppBrickDetails,
  AppBrickListItem,
  BRICK_INSTALLED,
  BRICK_NOT_INSTALLED,
  BrickCreateUpdateRequest,
  BrickDetails,
  BrickModel,
  EIProject,
  isBuiltinBrick,
  isIndexBrick,
  isLocalBrick,
  isUnsupportedEndpointError,
} from '@cloud-editor-mono/infrastructure';
import {
  AiModelImpulse,
  BrickDetailLogic,
  BrickDetailModel,
  ConfigureAppBrickDialogLogic,
  EDGE_IMPULSE_SOURCE,
  getAiModelPageUrl,
  getDownloadableSourceUrl,
  getHuggingFaceModelPlaceholderName,
  HUGGING_FACE_SOURCE,
  ModelDiskUsageWarning,
  TrainNewModelDialogLogic,
} from '@cloud-editor-mono/ui-components/lib/components-by-app/app-lab';
import { useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import { BoardScopedQuery } from '../boardScopedQuery';
import { GET_FILE_CONTENT_QUERY_KEY } from '../features/app/app-detail/hooks/useFileContents';
import { sendAppLabNotification } from '../features/notifications';
import { useAiModels } from '../providers/ai-models/aiModelsContext';
import { AuthContext } from '../providers/auth/authContext';
import { EdgeImpulseContext } from '../providers/edge-impulse/edgeImpulseContext';
import { RuntimeContext } from '../providers/runtime/runtimeContext';
import { bytesToGiB, useBoardResourcesStore } from '../store/boardResources';
import { encodeModelId, plainModelId } from '../utils/modelId';
import { useBrickVersions } from './useBrickVersions';
import { useCurrentBreadcrumbId } from './useCurrentSection';

const HUGGING_FACE_MODEL_COMPATIBLE_BRICK_IDS = ['arduino:llm'];

class ReadmeOfflineError extends Error {}

// readme_url is a GitHub page (github.com/<owner>/<repo>/blob/<ref>/<path>),
// which answers with HTML. raw.githubusercontent.com serves the same file as
// text and allows cross-origin requests.
export const toRawReadmeUrl = (url: string): string => {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return url;
  }
  if (parsed.hostname !== 'github.com') {
    return url;
  }
  const [owner, repo, kind, ...rest] = parsed.pathname
    .split('/')
    .filter(Boolean);
  if (kind !== 'blob' || rest.length < 2) {
    return url;
  }
  return `https://raw.githubusercontent.com/${owner}/${repo}/${rest.join('/')}`;
};

const fetchBrickReadme = async (url: string): Promise<string | null> => {
  // fetch rejects only when no HTTP response arrives: no connection, DNS or
  // CORS failure. An HTTP error status resolves.
  const response = await fetch(toRawReadmeUrl(url)).catch((error: unknown) => {
    throw new ReadmeOfflineError(String(error));
  });
  if (!response.ok) {
    throw new Error(`README request failed with status ${response.status}`);
  }
  if (response.headers.get('content-type')?.includes('text/html')) {
    return null;
  }
  return response.text();
};

// logic used in `arduino-app-cli` versions < 0.14.0
const NON_EDGE_IMPULSE_BRICK_IDS = [
  'arduino:llm',
  'arduino:vlm',
  'arduino:gesture_recognition',
  'arduino:asr',
  'arduino:tts',
];

const EDGE_IMPULSE_AI_FRAMEWORK: AiFramework = 'edgeimpulse';

// ai_frameworks_compatibility is missing on `arduino-app-cli` versions < 0.14.0
const supportsEdgeImpulse = (brick: BrickDetails | undefined): boolean => {
  if (brick?.ai_frameworks_compatibility) {
    return brick.ai_frameworks_compatibility.includes(
      EDGE_IMPULSE_AI_FRAMEWORK,
    );
  }
  return !NON_EDGE_IMPULSE_BRICK_IDS.includes(brick?.id ?? '');
};

const LOW_SPACE_THRESHOLD_BYTES = 1024 ** 3;
const UNKNOWN_SIZE_LOW_SPACE_THRESHOLD_BYTES = 0.5 * 1024 ** 3;

export const makeAppBrickDetailLogic = (appId?: string): BrickDetailLogic => {
  return (brickId) => useBrickDetailLogic(brickId, appId);
};

export const useBrickDetailLogic = (
  brickId: string,
  appId?: string,
): ReturnType<BrickDetailLogic> => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { appsStatus } = useContext(RuntimeContext);

  const {
    user: arduinoUser,
    login: arduinoLogin,
    isWelcomePageDismissed,
    dismissWelcomePage,
  } = useContext(AuthContext);
  const { user: edgeImpulseUser, login: edgeImpulseLogin } =
    useContext(EdgeImpulseContext);

  const isEdgeImpulseConnected = !!arduinoUser && !!edgeImpulseUser;

  const {
    openAndAssociateToDevice,
    enabledEIAutoRefresh,
    getEIProjectsByBrickType,
    downloadImpulse,
    currentDownloads,
    clearDownload,
    cancelModelDownload,
    installedModels,
    getInstalledModel,
    isModelOutdated,
    installAIModelSSE,
    downloadAIModelSSE,
  } = useAiModels();

  const homeDiskUsed = useBoardResourcesStore(
    (state) => state.resources?.homeDisk?.used,
  );
  const homeDiskTotal = useBoardResourcesStore(
    (state) => state.resources?.homeDisk?.total,
  );

  useEffect(() => {
    enabledEIAutoRefresh(true);
    return () => {
      enabledEIAutoRefresh(false);
    };
  }, [enabledEIAutoRefresh]);

  const { data: appDetail } = useQuery({
    queryKey: [BoardScopedQuery.LIST_MY_APPS, appId],
    queryFn: () => (appId ? getAppDetail(appId) : undefined),
    enabled: !!appId,
  });

  const breadcrumbId = useCurrentBreadcrumbId();
  const readOnly = !appId;
  const isReadOnlyApp =
    appDetail?.example === true || appDetail?.release === true;
  // Inspirations and Examples open the same example apps; only the
  // Inspirations origin locks every model, as releases do.
  const isLockedApp =
    appDetail?.release === true ||
    (appDetail?.example === true && breadcrumbId === 'inspirations');

  const { data: apiBrick, isLoading: isApiBrickLoading } = useQuery({
    queryKey: [BoardScopedQuery.GET_BRICK_DETAILS, brickId],
    queryFn: () => getBrickDetails(brickId),
    enabled: !!brickId,
  });

  // Keeps the app's brick list cached for selectInstalledModel.
  const { data: appBricks, isLoading: isAppBricksLoading } = useQuery({
    queryKey: [BoardScopedQuery.APP_BRICKS, appId],
    queryFn: () => getAppBricks(appId ?? ''),
    enabled: !!appId,
  });

  const isBrickInApp = !!appBricks?.some((item) => item.id === brickId);

  const { data: brickInstance, isLoading: isBrickInstanceLoading } = useQuery({
    queryKey: [BoardScopedQuery.GET_BRICK_INSTANCE, brickId, appId],
    queryFn: () => getAppBrickInstance(appId ?? '', brickId),
    // The CLI answers 500 for a Brick the app does not use. Gate on the
    // app-bricks query, which add and remove refresh; `appDetail` is not.
    enabled: !!appId && !!brickId && isBrickInApp,
  });
  const brickInstanceModelId = brickInstance?.model;
  // An App's own Brick is not in the CLI's Brick index, so the details request
  // answers 404 at once and the readme comes only from the instance, which
  // waits for the app's Brick list.
  const isBrickLoading =
    isApiBrickLoading || isAppBricksLoading || isBrickInstanceLoading;

  // The header version, until the details API sends one.
  const { data: bricksList } = useQuery({
    queryKey: [BoardScopedQuery.LIST_BRICKS],
    queryFn: () => getBricks(),
  });
  const catalogueVersion = bricksList?.find(
    (item) => item.id === brickId,
  )?.version;

  const appDetailName = appDetail?.name ?? '';
  const versionsApp = useMemo(() => {
    if (!appId || !isBrickInApp) {
      return undefined;
    }
    return { id: appId, name: appDetailName, isReadOnly: isReadOnlyApp };
  }, [appId, appDetailName, isBrickInApp, isReadOnlyApp]);
  const runningAppInfo = appsStatus?.runningApp;
  const runningApp = useMemo(() => {
    if (!runningAppInfo) {
      return undefined;
    }
    const section = runningAppInfo.example ? 'examples' : 'my-apps';
    return {
      name: runningAppInfo.name || runningAppInfo.id,
      open: (): void => {
        void navigate({ to: `/${section}/${runningAppInfo.id}` });
      },
    };
  }, [navigate, runningAppInfo]);
  const { versions, isInstalled } = useBrickVersions({
    brickId,
    brickName: apiBrick?.name,
    // An App's own Brick has no install state on the board.
    enabled: !!apiBrick && !isLocalBrick(apiBrick),
    hasReleases: isIndexBrick(apiBrick),
    app: versionsApp,
    runningApp,
  });

  // With a versions API the status comes from the releases: the CLI reports
  // every Brick as "installed".
  const brick = useMemo(() => {
    if (!apiBrick || isInstalled === undefined) {
      return apiBrick;
    }
    return {
      ...apiBrick,
      status: isInstalled ? BRICK_INSTALLED : BRICK_NOT_INSTALLED,
    };
  }, [apiBrick, isInstalled]);

  const usedByAppsInstances = useQueries({
    queries: (readOnly ? brick?.used_by_apps ?? [] : []).map((app) => ({
      queryKey: [BoardScopedQuery.GET_BRICK_INSTANCE, brickId, app.id],
      queryFn: () => getAppBrickInstance(app.id ?? '', brickId),
      enabled: !!app.id && !!brickId,
    })),
  });

  // useQueries returns a new array on every render; the joined ids keep the
  // callback below stable until the set of ids changes.
  const referencedModelIdsKey = usedByAppsInstances
    .map((query) => query.data?.model)
    .filter((model): model is string => !!model)
    .join('\n');
  const referencedModelIds = useMemo(
    () =>
      new Set(referencedModelIdsKey ? referencedModelIdsKey.split('\n') : []),
    [referencedModelIdsKey],
  );

  const isModelInstalledInApp = useCallback(
    (model: BrickDetailModel): boolean =>
      referencedModelIds.has(model.id) ||
      (model.edgeImpulseProps?.impulses ?? []).some(
        (impulse) =>
          !!impulse.installedModelId &&
          referencedModelIds.has(impulse.installedModelId),
      ),
    [referencedModelIds],
  );

  // The CLI sends readme_url, and no readme, for a Brick that is not installed.
  const readmeUrl = brick?.readme?.trim() ? undefined : brick?.readme_url;
  const {
    data: remoteReadme,
    error: remoteReadmeError,
    isLoading: isRemoteReadmeLoading,
  } = useQuery({
    queryKey: [BoardScopedQuery.GET_BRICK_README, brickId, readmeUrl],
    queryFn: () => fetchBrickReadme(readmeUrl ?? ''),
    enabled: !!readmeUrl,
  });
  const isReadmeOffline = remoteReadmeError instanceof ReadmeOfflineError;
  const isReadmeError = !!remoteReadmeError && !isReadmeOffline;

  const readme = useMemo(() => {
    if (brickInstance?.readme?.trim()) {
      return brickInstance.readme;
    }
    if (brick?.readme?.trim()) {
      return brick.readme;
    }
    if (remoteReadme?.trim()) {
      return remoteReadme;
    }
    return null;
  }, [brick, brickInstance, remoteReadme]);
  const isReadmeLoading = isRemoteReadmeLoading && !readme;

  // The file paths are part of both keys: a Brick that is not installed has
  // none, and an install adds them without changing the Brick id.
  const apiDocsPath = brick?.api_docs_path;
  const { data: apiDocs } = useQuery({
    queryKey: [BoardScopedQuery.GET_BRICK_API_DOCS, brickId, apiDocsPath],
    queryFn: () => {
      if (!apiDocsPath) {
        return null;
      }
      return getFileContent(apiDocsPath);
    },
    enabled: !!brick,
  });

  const examplePaths = (brick?.code_examples ?? [])
    .map((example) => example.path)
    .filter((path): path is string => !!path);
  const { data: examples } = useQuery({
    queryKey: [BoardScopedQuery.GET_BRICK_EXAMPLES, brickId, examplePaths],
    queryFn: async () => {
      const items =
        brick?.code_examples?.filter((example) => example.path) ?? [];
      if (items.length === 0) {
        return null;
      }
      return Promise.all(
        items.map(async (example) => ({
          content:
            '```python\n' + (await getFileContent(example.path!)) + '\n```',
          path: example.path!,
          exampleName: example.name ?? undefined,
          exampleId: example.encoded_id ?? undefined,
        })),
      );
    },
    enabled: !!brick,
  });

  // No brick declares a model the user has only just typed a source for, so the
  // placeholder row comes from the download registry, not from local state.
  const huggingFaceModelDownloads = useMemo(
    () =>
      Object.entries(currentDownloads || {}).filter(
        ([, info]) => info.linkedBrickId === brickId && !info.error,
      ),
    [brickId, currentDownloads],
  );

  const models: BrickDetailModel[] = useMemo(() => {
    const isEdgeImpulseBrick = supportsEdgeImpulse(brick);

    // Builtin arduino models
    const builtInModels: BrickDetailModel[] = (brick?.compatible_models || [])
      .map((m) => getInstalledModel(m.id ?? ''))
      .filter((m): m is AIModelItem => !!m && !!m.is_builtin)
      .map(mapModelToBrickDetailModel);

    const customAiModels: BrickDetailModel[] = (brick?.compatible_models || [])
      .map((m) => getInstalledModel(m.id ?? ''))
      .filter(
        (m): m is AIModelItem =>
          !!m && !isUserEdgeImpulseProjectModel(m) && !m.is_builtin,
      )
      .map(mapModelToBrickDetailModel);

    // Remote edge impulse studio models
    const currentRemoteEdgeImpulseProject = isEdgeImpulseBrick
      ? getEIProjectsByBrickType(brick?.id ?? '')
      : [];

    const remoteEgeImpulseModels: BrickDetailModel[] =
      currentRemoteEdgeImpulseProject.map((project: EIProject) => {
        // Impulses known to the board but missing from the remote project
        // (e.g. deleted from Edge Impulse studio, or offered for download
        // without being installed). Their installed state comes from `status`.
        const orphanImpulses = (installedModels || [])
          .filter(
            (model) =>
              model.metadata?.['ei-project-id'] === project.id.toString() &&
              !project.impulses?.find(
                (impulse) =>
                  impulse.id.toString() === model.metadata?.['ei-impulse-id'],
              ),
          )
          .map((model) => {
            const isInstalled = model.status === 'installed';
            return {
              id: model.metadata?.['ei-impulse-id'] ?? '',
              name: model.metadata?.['ei-impulse-name'] ?? '',
              isInstalled,
              installedModelId: isInstalled ? model.id : undefined,
              // Known to the board: downloadable by id without an EI login.
              downloadModelId: model.id,
              isOutdated: false,
            };
          });

        const remoteImpulses = (project.impulses || []).map((i) => {
          const installed = getInstalledModel(
            project.id.toString(),
            i.id.toString(),
          );
          // The id the board installs a linked impulse as. It keeps the
          // impulse matched to the brick's model after an uninstall, so it is
          // spelled as `brickInstance.model` is: encoded by a current daemon,
          // plain by an older one.
          const plainId = `ei-model-${project.id}-${i.id}`;
          const isPlainInUseId = brickInstanceModelId === plainId;
          const modelId = isPlainInUseId ? plainId : encodeModelId(plainId);
          return {
            id: i.id.toString(),
            name: i.name,
            isInstalled: !!installed,
            installedModelId: installed?.id,
            modelId,
            // The outdated lookup is keyed the way `app.yaml` names a model,
            // not the way a models response addresses one.
            isOutdated: installed
              ? isModelOutdated(plainModelId(installed))
              : undefined,
          };
        });

        return {
          id: project.id.toString(),
          name: project.name.toString(),
          description: project.description,
          isBuiltIn: false,
          source: EDGE_IMPULSE_SOURCE,
          origin: 'edge-impulse-user-project',
          isInstalled:
            remoteImpulses.some((i) => i.isInstalled) ||
            orphanImpulses.some((i) => i.isInstalled),
          metadata: project.metadata,
          edgeImpulseProps: {
            projectId: project.id.toString(),
            impulses: [...remoteImpulses, ...orphanImpulses],
          },
        };
      });

    // For faster lookup
    const remoteModelsIdSet = new Set(
      remoteEgeImpulseModels.map((p) => p.edgeImpulseProps?.projectId),
    );

    // Edge Impulse models known to the board but not backed by a linked remote
    // EI project. This covers two cases now that the board can expose EI models
    // without a linked EI account:
    //   1. Orphans: a model installed on the board whose project was deleted /
    //      is no longer available in Edge Impulse studio.
    //   2. Unlinked: a model the board offers for download that has not been
    //      installed yet (`status !== 'installed'`).
    // Previously every EI model returned here implied installation had taken
    // place, so we must derive the installed state from `status` rather than
    // assume it.
    const orphanEdgeImpulseModels = (installedModels || []).reduce((acc, m) => {
      const projectId = m.metadata?.['ei-project-id'];
      if (
        !isEdgeImpulseBrick ||
        !isUserEdgeImpulseProjectModel(m) ||
        !projectId ||
        m.is_builtin ||
        remoteModelsIdSet.has(projectId) ||
        !m.brick_ids?.includes(brick?.id ?? '') // only compatible category
      ) {
        // Exclude builtin models and models with associated remote edge impulse projects
        return acc;
      }

      const isInstalled = m.status === 'installed';

      const impulse: AiModelImpulse = {
        id: m.metadata?.['ei-impulse-id'] ?? '',
        name: m.metadata?.['ei-impulse-name'] ?? '',
        isInstalled,
        // Only installed models can be selected/uninstalled by their model id.
        installedModelId: isInstalled ? m.id : undefined,
        // Known to the board: downloadable by id without an EI login.
        downloadModelId: m.id,
        isOutdated: false,
      };

      if (!acc[projectId]) {
        acc[projectId] = {
          id: projectId,
          name: m.name ?? '',
          description: m.description ?? '',
          isBuiltIn: false,
          isInstalled,
          source: EDGE_IMPULSE_SOURCE,
          origin: m.origin,
          metadata: m.metadata ?? {},
          edgeImpulseProps: { projectId, impulses: [] },
        };
      } else if (isInstalled) {
        // A project is installed as soon as any of its impulses is.
        acc[projectId].isInstalled = true;
      }
      acc[projectId].edgeImpulseProps!.impulses.push(impulse);
      return acc;
    }, {} as Record<string, BrickDetailModel>);

    const huggingFaceModels: BrickDetailModel[] = huggingFaceModelDownloads.map(
      ([source, info]) => ({
        id: source,
        name: getHuggingFaceModelPlaceholderName(source, info.fileName),
        description: '',
        source: HUGGING_FACE_SOURCE,
        origin: 'user',
        metadata: {
          source: HUGGING_FACE_SOURCE,
        },
        isInstalled: false,
        isBuiltIn: false,
        isPlaceholder: true,
      }),
    );

    return [
      ...builtInModels,
      ...customAiModels,
      ...huggingFaceModels,
      ...remoteEgeImpulseModels,
      ...Object.values(orphanEdgeImpulseModels),
    ];
  }, [
    brick,
    brickInstanceModelId,
    getEIProjectsByBrickType,
    getInstalledModel,
    installedModels,
    isModelOutdated,
    huggingFaceModelDownloads,
  ]);

  // Computed once per models and disk state, so a memoised model row receives
  // the same warning object until something it shows changes.
  const diskUsageWarnings = useMemo(() => {
    const warnings = new Map<string, ModelDiskUsageWarning>();
    if (homeDiskUsed == null || homeDiskTotal == null || homeDiskTotal <= 0) {
      return warnings;
    }

    const availableBytes = Math.max(0, homeDiskTotal - homeDiskUsed);
    const seenModelIds = new Set<string>();
    for (const model of models) {
      // The first model with an id wins, as a lookup with `find` would.
      if (seenModelIds.has(model.id)) {
        continue;
      }
      seenModelIds.add(model.id);
      if (model.size != null && model.size <= 0) {
        continue;
      }

      const remainingBytes = availableBytes - (model.size ?? 0);
      const lowSpaceThresholdBytes =
        model.size == null
          ? UNKNOWN_SIZE_LOW_SPACE_THRESHOLD_BYTES
          : LOW_SPACE_THRESHOLD_BYTES;
      if (remainingBytes >= lowSpaceThresholdBytes) {
        continue;
      }
      const isInsufficientSpace = remainingBytes < 0;
      warnings.set(model.id, {
        used: bytesToGiB(homeDiskUsed),
        total: bytesToGiB(homeDiskTotal),
        available: bytesToGiB(
          isInsufficientSpace ? availableBytes : remainingBytes,
        ),
        severity: isInsufficientSpace ? 'error' : 'warning',
      });
    }
    return warnings;
  }, [models, homeDiskTotal, homeDiskUsed]);

  const diskUsageWarning = useCallback(
    (modelId: string): ModelDiskUsageWarning | undefined =>
      diskUsageWarnings.get(modelId),
    [diskUsageWarnings],
  );

  const updateModelInUse = useCallback(
    async (
      modelId: string,
      dismissSuccessNotification?: boolean,
    ): Promise<void> => {
      // Optimistic update
      queryClient.setQueryData(
        [BoardScopedQuery.GET_BRICK_INSTANCE, brickId, appId],
        (prev: AppBrickDetails | undefined) => ({ ...prev, model: modelId }),
      );

      const prevId = brickInstance?.model;
      const success = await updateAppBrick(appId ?? '', brickId, {
        model: modelId,
      });
      if (success) {
        if (appDetail?.path) {
          queryClient.invalidateQueries({
            queryKey: [
              GET_FILE_CONTENT_QUERY_KEY,
              appDetail.path + '/app.yaml',
            ],
          });
        }
        !dismissSuccessNotification &&
          sendAppLabNotification({
            message: `AI model successfully added to ${
              brick?.name ?? ''
            } brick`,
            variant: 'success',
          });
      } else {
        queryClient.setQueryData(
          [BoardScopedQuery.GET_BRICK_INSTANCE, brickId, appId],
          (prev: AppBrickDetails | undefined) => ({ ...prev, model: prevId }),
        );
        sendAppLabNotification({
          message: 'An error occurred while setting model',
          variant: 'error',
        });
      }
    },
    [appId, appDetail, brick?.name, brickId, brickInstance?.model, queryClient],
  );

  const selectInstalledModel = useCallback(
    async (modelId: string): Promise<boolean> => {
      // Before "Add" the daemon rejects a model update for a brick the app
      // does not have. Read from the cache because "Add" can happen while
      // the download runs.
      const appBricks = queryClient.getQueryData<AppBrickListItem[]>([
        BoardScopedQuery.APP_BRICKS,
        appId,
      ]);
      if (readOnly || !appBricks?.some((b) => b.id === brickId)) {
        return false;
      }
      await updateModelInUse(modelId, true);
      return true;
    },
    [appId, brickId, queryClient, readOnly, updateModelInUse],
  );

  // Guarded: a brick-details entry that was reset must not come back as a lone
  // `compatible_models` list with no id, name or author.
  const addCompatibleModel = useCallback(
    (model: BrickModel) => {
      queryClient.setQueryData(
        [BoardScopedQuery.GET_BRICK_DETAILS, brickId],
        (prev: BrickDetails | undefined) => {
          if (!prev) {
            return prev;
          }
          const models = prev.compatible_models || [];
          return models.some((m) => m.id === model.id)
            ? prev
            : { ...prev, compatible_models: models.concat(model) };
        },
      );
    },
    [brickId, queryClient],
  );

  const downloadGenericModel = useCallback(
    async (modelId: string): Promise<void> => {
      const installed = await installAIModelSSE(modelId);
      if (installed) {
        await selectInstalledModel(installed.id);
      }
    },
    [installAIModelSSE, selectInstalledModel],
  );

  const downloadEIModel = useCallback(
    async (projectId: string, impulseId: string) => {
      const impulse = models
        .find((m) => m.edgeImpulseProps?.projectId === projectId)
        ?.edgeImpulseProps?.impulses.find((i) => i.id === impulseId);

      // Unlinked Edge Impulse models are already known to the board and can be
      // downloaded by id through the generic, login-free path (no Edge Impulse
      // account required). Progress is reported under `projectId` so the model
      // card's progress bar keeps working.
      if (impulse?.downloadModelId) {
        const modelId = impulse.downloadModelId;
        const installed = await installAIModelSSE(modelId, {
          progressKey: projectId,
        });
        if (installed) {
          await selectInstalledModel(installed.id);
        }
        return;
      }

      // Linked Edge Impulse models are installed from the Edge Impulse cloud,
      // which requires a linked account.
      const model = await downloadImpulse(projectId, impulseId);
      if (model) {
        addCompatibleModel(model);

        // Select model
        const isModelInUse = await selectInstalledModel(model.id);
        if (isModelInUse) {
          sendAppLabNotification({
            message: `Installation complete ${model.name} is now installed and in use`,
            variant: 'success',
          });
        }
      }
    },
    [
      addCompatibleModel,
      models,
      installAIModelSSE,
      downloadImpulse,
      selectInstalledModel,
    ],
  );

  const [uninstallingModels, setUninstallingModels] = useState<
    Record<string, boolean>
  >({});

  // Synchronous re-entrancy guard: `uninstallingModels` state can't stop a
  // rapid double-click (both calls read the same stale state before React
  // re-renders), which would fire two "uninstalled" snackbars. A ref updates
  // immediately, so a second call for the same model while one is in flight is
  // ignored.
  const uninstallingModelsRef = useRef<Record<string, boolean>>({});

  const isModelUninstalling = useCallback(
    (modelId: string): boolean => !!uninstallingModels[modelId],
    [uninstallingModels],
  );

  const removeModel = useCallback(
    async (modelId: string, isForced?: boolean): Promise<void> => {
      if (uninstallingModelsRef.current[modelId]) {
        return;
      }
      uninstallingModelsRef.current[modelId] = true;
      setUninstallingModels((prev) => ({ ...prev, [modelId]: true }));
      try {
        const removedModel = getInstalledModel(modelId);
        const modelName = removedModel?.name;
        // A user-linked model is listed only while it is downloaded; a declared
        // one stays on the list as downloadable.
        const isUserModel = removedModel?.origin === 'user';
        await deleteAIModel(modelId, isForced);
        queryClient.setQueryData(
          [BoardScopedQuery.GET_INSTALLED_MODELS],
          (prev: AIModelItem[] | undefined) => {
            return (
              (prev || [])
                .filter((model) => !(isUserModel && model.id === modelId))
                // update the model just downloaded with id `modelId` to have `status: 'not-installed'`
                .map((model) =>
                  model.id === modelId
                    ? { ...model, status: 'not-installed' as const }
                    : model,
                )
            );
          },
        );

        if (isUserModel) {
          // It is gone from the board, so no brick can offer it any more — every
          // cached brick, not just this one.
          queryClient.setQueriesData(
            { queryKey: [BoardScopedQuery.GET_BRICK_DETAILS] },
            (prev: BrickDetails | undefined) =>
              prev && {
                ...prev,
                compatible_models: (prev.compatible_models || []).filter(
                  (m) => m.id !== modelId,
                ),
              },
          );
        }

        queryClient.invalidateQueries({
          queryKey: [BoardScopedQuery.GET_INSTALLED_MODELS],
        });

        sendAppLabNotification({
          message: `${modelName} successfully uninstalled`,
          variant: 'success',
        });
      } catch (error) {
        if (error instanceof Error) {
          sendAppLabNotification({
            message: error.message,
            variant: 'error',
          });
        } else {
          console.error(error);
        }
      } finally {
        uninstallingModelsRef.current[modelId] = false;
        setUninstallingModels((prev) => ({ ...prev, [modelId]: false }));
      }
    },
    [getInstalledModel, queryClient],
  );

  const getDownloadInfo = useCallback(
    (projectId: string) => {
      const downloadItem = currentDownloads?.[projectId];
      return downloadItem;
    },
    [currentDownloads],
  );

  const openExternalLink = useCallback((url: string): void => {
    if (!url) {
      console.warn('Cannot open empty url');
      return;
    }
    openLinkExternal(url);
  }, []);

  const openModelPage = useCallback(
    (modelId: string, impulseId?: string) => {
      const model = models.find((m) => m.id === modelId);
      if (!model) {
        return;
      }

      const url = getAiModelPageUrl(model, impulseId);
      if (!url) return;
      openExternalLink(url);
    },
    [models, openExternalLink],
  );

  const [configureDialogOpen, setConfigureDialogOpen] = useState(false);
  const configureDialogLogic: ConfigureAppBrickDialogLogic = useCallback(
    useConfigureAppBrickDialog,
    [],
  );
  const configureDialogProps:
    | ReturnType<BrickDetailLogic>['configureDialogProps']
    | undefined = useMemo(
    () =>
      !readOnly && appId && !!brickInstance
        ? {
            appId,
            logic: configureDialogLogic,
            open: configureDialogOpen,
            setOpen: setConfigureDialogOpen,
            onOpenExternal: openExternalLink,
          }
        : undefined,
    [
      appId,
      brickInstance,
      configureDialogLogic,
      configureDialogOpen,
      openExternalLink,
      readOnly,
    ],
  );

  const trainNewModelEnabled = supportsEdgeImpulse(brick) && !isReadOnlyApp;

  const [trainNewModelDialogOpen, setTrainNewModelDialogOpen] = useState(false);

  const trainNewModelDialogProps:
    | ReturnType<BrickDetailLogic>['trainNewModelDialogProps']
    | undefined = useMemo(
    () =>
      trainNewModelEnabled
        ? {
            open: trainNewModelDialogOpen,
            onOpenChange: setTrainNewModelDialogOpen,
            logic: (): ReturnType<TrainNewModelDialogLogic> => ({
              isArduinoConnected: !!arduinoUser,
              isEdgeImpulseConnected: !!edgeImpulseUser,
              isWelcomePageDismissed: !!isWelcomePageDismissed,
              dismissWelcomePage,
              arduinoLogin,
              edgeImpulseLogin,
              openEdgeImpulse: openAndAssociateToDevice,
            }),
          }
        : undefined,
    [
      arduinoLogin,
      arduinoUser,
      dismissWelcomePage,
      edgeImpulseLogin,
      edgeImpulseUser,
      isWelcomePageDismissed,
      openAndAssociateToDevice,
      trainNewModelDialogOpen,
      trainNewModelEnabled,
    ],
  );

  const onTrainNewModelClick = useCallback(() => {
    if (isEdgeImpulseConnected) {
      openAndAssociateToDevice();
      return;
    }
    setTrainNewModelDialogOpen(true);
  }, [isEdgeImpulseConnected, openAndAssociateToDevice]);

  const addHuggingFaceModelEnabled =
    HUGGING_FACE_MODEL_COMPATIBLE_BRICK_IDS.includes(brick?.id ?? '') &&
    !isReadOnlyApp;

  const downloadHuggingFaceModel = useCallback(
    (source: string): Promise<void> =>
      new Promise<void>((resolve, reject) => {
        downloadAIModelSSE(source, {
          linkedBrickId: brickId,
          onStarted: resolve,
          onError: (error) => {
            if (isUnsupportedEndpointError(error)) {
              resolve();
              return;
            }
            reject(error);
          },
        })
          .then(async (installed) => {
            if (installed) {
              addCompatibleModel(installed);
            }

            clearDownload(source);

            if (installed) {
              await selectInstalledModel(installed.id);
            }
          })
          .catch((error: unknown) => {
            clearDownload(source);
            reject(error);
          });
      }),
    [
      addCompatibleModel,
      brickId,
      clearDownload,
      downloadAIModelSSE,
      selectInstalledModel,
    ],
  );

  const isHuggingFaceModelSourceDownloading = useCallback(
    (source: string): boolean => !!currentDownloads?.[source]?.isDownloading,
    [currentDownloads],
  );

  const isHuggingFaceModelSourceInstalled = useCallback(
    (source: string): boolean =>
      models.some(
        (model) =>
          model.isInstalled && getDownloadableSourceUrl(model) === source,
      ),
    [models],
  );

  const [addHuggingFaceModelDialogOpen, setAddHuggingFaceModelDialogOpen] =
    useState(false);

  const addHuggingFaceModelDialogProps: ReturnType<BrickDetailLogic>['addHuggingFaceModelDialogProps'] =
    useMemo(
      () =>
        addHuggingFaceModelEnabled
          ? {
              open: addHuggingFaceModelDialogOpen,
              onOpenChange: setAddHuggingFaceModelDialogOpen,
              downloadModel: downloadHuggingFaceModel,
              isSourceDownloading: isHuggingFaceModelSourceDownloading,
              isSourceInstalled: isHuggingFaceModelSourceInstalled,
              onOpenExternal: openExternalLink,
            }
          : undefined,
      [
        addHuggingFaceModelEnabled,
        addHuggingFaceModelDialogOpen,
        downloadHuggingFaceModel,
        isHuggingFaceModelSourceDownloading,
        isHuggingFaceModelSourceInstalled,
        openExternalLink,
      ],
    );

  return {
    brick,
    isBrickLoading,
    brickInstance,
    isCustomBrick: !isBuiltinBrick(brick),
    readOnly,
    addHuggingFaceModelEnabled,
    readme,
    isReadmeOffline,
    isReadmeError,
    isReadmeLoading,
    apiDocs,
    examples,
    models,
    configureDialogProps,
    trainNewModelDialogProps,
    addHuggingFaceModelDialogProps,
    diskUsageWarning,
    trainNewModelEnabled,
    isReadOnlyApp,
    isLockedApp,
    openExternalLink,
    openModelPage,
    onTrainNewModelClick,
    removeModel,
    downloadEIModel,
    downloadGenericModel,
    cancelModelDownload,
    getDownloadInfo,
    updateModelInUse,
    isModelUninstalling,
    isModelInstalledInApp,
    version: catalogueVersion,
    versions,
  };
};

export const useConfigureAppBrickDialog: ConfigureAppBrickDialogLogic = (
  params,
) => {
  const { appId, brickId, open } = params;

  const queryClient = useQueryClient();

  const confirmAction = useCallback(
    async (req: BrickCreateUpdateRequest): Promise<boolean> => {
      if (!brickId) {
        console.error('Brick ID is required to update brick');
        return false;
      }
      const success = await updateAppBrick(appId, brickId, req);
      if (success) {
        queryClient.invalidateQueries({
          queryKey: [BoardScopedQuery.GET_BRICK_INSTANCE, brickId, appId],
        });
        queryClient.invalidateQueries({
          queryKey: [BoardScopedQuery.APP_BRICKS, appId],
        });
      }
      return success;
    },
    [appId, brickId, queryClient],
  );

  const { data: brickInstance } = useQuery({
    queryKey: [BoardScopedQuery.GET_BRICK_INSTANCE, brickId, appId],
    queryFn: () => getAppBrickInstance(appId ?? '', brickId!),
    enabled: !!appId && !!brickId && open,
  });

  return {
    brickInstance,
    confirmAction,
  };
};

// `origin` is the authoritative answer, but a daemon older than the
// one-endpoint API sends none: there, the Edge Impulse metadata is the only
// thing that names a model as the user's own deployment.
const isUserEdgeImpulseProjectModel = (model: AIModelItem): boolean =>
  model.origin
    ? model.origin === 'edge-impulse-user-project'
    : !!model.metadata?.['ei-project-id'];

const getModelSource = (model: AIModelItem): string | undefined => {
  if (model.metadata?.source) {
    return model.metadata.source;
  }

  switch (model.origin) {
    case 'user':
      return HUGGING_FACE_SOURCE;
    case 'edge-impulse-user-project':
      return EDGE_IMPULSE_SOURCE;
    // `curated` says the board's list declares the model, not where it came
    // from; those entries name their provider in metadata, read above.
    default:
      return undefined;
  }
};

const mapModelToBrickDetailModel = (model: AIModelItem): BrickDetailModel => ({
  id: model.id,
  name: model.name ?? '',
  description: model.description ?? '',
  source: getModelSource(model),
  origin: model.origin,
  url: model.metadata?.['ei-model-url'],
  metadata: model.metadata ?? {},
  size: model.size ?? undefined,
  isInstalled: model.status === 'installed',
  isBuiltIn: !!model.is_builtin,
});
