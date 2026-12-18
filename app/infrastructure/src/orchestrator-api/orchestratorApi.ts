import { Config } from '@cloud-editor-mono/common';
import { WretchError } from 'wretch/resolver';

import {
  defaultHandleError,
  httpDelete,
  httpDeleteRaw,
  httpGet,
  httpGetRaw,
  httpPatch,
  httpPatchRaw,
  httpPost,
  httpPostRaw,
  httpPut,
  httpPutRaw,
} from '../fetch';
import { finalPart, multipartBoundary } from '../fetch/multipart';
import {
  EventSourceHandlers,
  getEventSource,
  postEventSource,
  putEventSource,
  SERVER_CLOSED_ERROR_CODE,
} from '../fetch-event-source';
import { getWebSocket, WebSocketHandlers } from '../websocket';
import { mapBrickResponse } from './mapper';
import {
  AIModelItem,
  AIModelsListResult,
  AppBrickDetails,
  AppDetailedInfo,
  AppPort,
  BrickCreateUpdateRequest,
  BrickDetails,
  BrickUninstallResult,
  CloneAppRequest,
  CloneAppResult,
  CreateAppRequest,
  CreateAppResult,
  DownloadAIModelRequest,
  ErrorData,
  ExampleCatalogResult,
  GetConfigResult,
  LibraryListResponse,
  ListAppBrickInstancesResult,
  ListAppParams,
  ListAppPortsResult,
  ListAppResult,
  ListBrickResult,
  ListLibrariesParams,
  ReleaseBuildRequest,
  ReleaseInstallResult,
  StreamEventType,
  SystemPropertyKeysResponse,
  SystemPropertyValue,
  UpdateAppDetailRequest,
  UpdateCheckResult,
  Version,
} from './orchestratorApi.type';

export const APP_NAME_IN_USE_ERROR = 'APP_NAME_IN_USE';
export const APP_NAME_INVALID_ERROR = 'APP_NAME_INVALID';
export const BOARD_STORAGE_FULL_ERROR = 'BOARD_STORAGE_FULL';
export const RELEASE_ALREADY_INSTALLED_ERROR = 'RELEASE_ALREADY_INSTALLED';
// SSE error code sent by arduino-app-cli (sse.go, AppAlreadyExistsErr).
const APP_ALREADY_EXISTS_SSE_CODE = 'app_already_exists';

// arduino-app-cli has no error code for this: it answers 400 with this text when a name's slug is empty.
const INVALID_APP_NAME_DETAILS = 'invalid app name';

const isInvalidAppNameError = (error: WretchError): boolean =>
  error.status === 400 &&
  typeof error.json?.details === 'string' &&
  error.json.details.includes(INVALID_APP_NAME_DETAILS);

function handleOrchestratorError(error: WretchError): never {
  if (isInvalidAppNameError(error)) {
    throw new Error(APP_NAME_INVALID_ERROR);
  }
  if (error.status === 507) {
    throw new Error(BOARD_STORAGE_FULL_ERROR);
  }
  if (error.status === 409) {
    throw new Error(APP_NAME_IN_USE_ERROR);
  }
  if (error.json && error.json.details) {
    throw new Error(error.json.details);
  }
  throw error;
}

export async function getAppsV1Request(
  params: ListAppParams,
  origin: string = Config.ORCHESTRATOR_API_URL,
): Promise<ListAppResult> {
  const endpoint = `/v1/apps`;

  const response = await httpGet<ListAppResult>({
    url: origin,
    endpoint,
    params: params.query,
  });

  if (!response) {
    throw new Error(
      `Call to "${endpoint}" did not respond with the expected result`,
    );
  }

  return response;
}

export async function getAppDetailV1Request(
  id: string,
  origin: string = Config.ORCHESTRATOR_API_URL,
): Promise<AppDetailedInfo> {
  const endpoint = `/v1/apps/${id}`;

  const response = await httpGet<AppDetailedInfo>({ url: origin, endpoint });

  if (!response) {
    throw new Error(
      `Call to "${endpoint}" did not respond with the expected result`,
    );
  }

  return response;
}

export async function createAppV1Request(
  body: CreateAppRequest,
  origin: string = Config.ORCHESTRATOR_API_URL,
): Promise<string | undefined> {
  const endpoint = `/v1/apps`;

  const response = await httpPost<CreateAppResult>({
    url: origin,
    endpoint,
    body,
    handleError: handleOrchestratorError,
  });

  return response?.id;
}

export async function getAppBricksV1Request(
  id: string,
  origin: string = Config.ORCHESTRATOR_API_URL,
): Promise<ListAppBrickInstancesResult> {
  const endpoint = `/v1/apps/${id}/bricks`;

  const response = await httpGet<ListAppBrickInstancesResult>({
    url: origin,
    endpoint,
  });

  if (!response) {
    throw new Error(
      `Call to "${endpoint}" did not respond with the expected result`,
    );
  }

  return response;
}

export async function getAppPortsV1Request(
  id: string,
  origin: string = Config.ORCHESTRATOR_API_URL,
): Promise<AppPort[]> {
  const endpoint = `/v1/apps/${id}/exposed-ports`;

  const response = await httpGet<ListAppPortsResult>({ url: origin, endpoint });

  if (!response) {
    throw new Error(
      `Call to "${endpoint}" did not respond with the expected result`,
    );
  }

  return response.ports || [];
}

function handleUpdateAppError(error: WretchError): void {
  if (isInvalidAppNameError(error)) {
    throw new Error(APP_NAME_INVALID_ERROR);
  }
  defaultHandleError(error);
}

export async function updateAppDetailV1Request(
  id: string,
  body: UpdateAppDetailRequest,
  origin: string = Config.ORCHESTRATOR_API_URL,
): Promise<string | undefined> {
  const endpoint = `/v1/apps/${id}`;

  const response = await httpPatch<AppDetailedInfo>({
    url: origin,
    endpoint,
    body,
    handleError: handleUpdateAppError,
  });

  return response?.id;
}

export async function deleteAppV1Request(
  id: string,
  origin: string = Config.ORCHESTRATOR_API_URL,
): Promise<boolean> {
  const endpoint = `/v1/apps/${id}`;

  const response = await httpDeleteRaw({ url: origin, endpoint });

  return response?.status === 200;
}

const responseBlob = (
  response: Response | void,
  endpoint: string,
): Promise<Blob> => {
  if (!response) {
    throw new Error(
      `Call to "${endpoint}" did not respond with the expected result`,
    );
  }
  return response.blob();
};

export async function exportAppArchiveV1Request(
  id: string,
  includeData: boolean,
  abortController?: AbortController,
  origin: string = Config.ORCHESTRATOR_API_URL,
): Promise<Blob> {
  const endpoint = `/v1/apps/${id}/export`;

  const response = await httpGetRaw({
    url: origin,
    endpoint,
    abortController,
    params: { include_data: includeData.toString() },
  });

  return responseBlob(response, endpoint);
}

export async function getAppBrickInstanceV1Request(
  appId: string,
  brickId: string,
  origin: string = Config.ORCHESTRATOR_API_URL,
): Promise<AppBrickDetails> {
  const endpoint = `/v1/apps/${appId}/bricks/${brickId}`;

  const response = await httpGet<AppBrickDetails>({ url: origin, endpoint });

  if (!response) {
    throw new Error(
      `Call to "${endpoint}" did not respond with the expected result`,
    );
  }

  return response;
}

export async function addAppBrickV1Request(
  appId: string,
  brickId: string,
  params: BrickCreateUpdateRequest,
  origin: string = Config.ORCHESTRATOR_API_URL,
): Promise<boolean> {
  const endpoint = `/v1/apps/${appId}/bricks/${brickId}`;

  const response = await httpPutRaw({
    url: origin,
    endpoint,
    body: params,
  });

  return response?.status === 200;
}

export async function deleteAppBrickV1Request(
  appId: string,
  brickId: string,
  origin: string = Config.ORCHESTRATOR_API_URL,
): Promise<boolean> {
  const endpoint = `/v1/apps/${appId}/bricks/${brickId}`;

  const response = await httpDeleteRaw({ url: origin, endpoint });

  return response?.status === 200;
}

export async function updateAppBrickV1Request(
  appId: string,
  brickId: string,
  params: BrickCreateUpdateRequest,
  origin: string = Config.ORCHESTRATOR_API_URL,
): Promise<boolean> {
  const endpoint = `/v1/apps/${appId}/bricks/${brickId}`;

  const response = await httpPatchRaw({
    url: origin,
    endpoint,
    body: params,
  });

  return response?.status === 200;
}

export async function addAppCustomBrickV1Request(
  appId: string,
  body: { name: string; description?: string },
  origin: string = Config.ORCHESTRATOR_API_URL,
): Promise<{ id: string }> {
  const endpoint = `/v1/apps/${appId}/bricks`;

  const response = await httpPost<{
    id: string;
  }>({
    url: origin,
    endpoint,
    body,
    params: { skip_compose: 'true' },
    handleError: (error) => {
      throw error;
    },
    errorType: 'text',
  });

  if (!response) {
    throw new Error(
      `Call to "${endpoint}" did not respond with the expected result`,
    );
  }

  return response;
}

export async function renameAppCustomBrickV1Request(
  appId: string,
  brickId: string,
  params: { name: string },
  origin: string = Config.ORCHESTRATOR_API_URL,
): Promise<string | null> {
  const endpoint = `/v1/apps/${appId}/bricks/${brickId}/rename`;

  const response = await httpPost<{ id: string }>({
    url: origin,
    endpoint,
    body: params,
  });

  return response?.id ?? null;
}

export async function cloneAppV1Request(
  id: string,
  body: CloneAppRequest = {},
  origin: string = Config.ORCHESTRATOR_API_URL,
): Promise<string | undefined> {
  const endpoint = `/v1/apps/${id}/clone`;

  const response = await httpPost<CloneAppResult>({
    url: origin,
    endpoint,
    body,
    handleError: handleOrchestratorError,
  });

  return response?.id;
}

// The build response is multipart/mixed: heartbeat and progress parts while
// the build runs, then the archive or the build error as the last part.
const buildResponseArchive = async (
  response: Response | void,
  endpoint: string,
): Promise<Blob> => {
  if (!response) {
    throw new Error(
      `Call to "${endpoint}" did not respond with the expected result`,
    );
  }
  const boundary = multipartBoundary(response.headers.get('Content-Type'));
  // A daemon that predates the multipart response sends the archive as the body.
  if (!boundary) return response.blob();

  const part = finalPart(
    new Uint8Array(await response.arrayBuffer()),
    boundary,
  );
  if (!part) {
    throw new Error(
      `Call to "${endpoint}" ended before the release archive was complete`,
    );
  }
  if (part.contentType === 'application/json') {
    const error = JSON.parse(new TextDecoder().decode(part.content)) as {
      details?: string;
    };
    if (error.details) throw new Error(error.details);
  }
  if (part.contentType !== 'application/gzip') {
    throw new Error(
      `Call to "${endpoint}" ended before the release archive was complete`,
    );
  }
  return new Blob([part.content], { type: part.contentType });
};

// Resolves with the release archive when the build is over: it is the last
// part of the response. Progress is on the build events stream.
export async function createAppBuildV1Request(
  id: string,
  body: ReleaseBuildRequest,
  abortController?: AbortController,
  origin: string = Config.ORCHESTRATOR_API_URL,
): Promise<Blob> {
  const endpoint = `/v1/apps/${id}/build`;

  const response = await httpPostRaw({
    url: origin,
    endpoint,
    body,
    abortController,
    handleError: handleOrchestratorError,
  });

  return buildResponseArchive(response, endpoint);
}

// The response is the progress stream. It resolves with the `done` payload and
// rejects with the daemon's message on `error`. It does not retry: a second
// upload of the same archive only fails as already installed.
export async function installAppReleaseV1Request(
  archive: Blob,
  fileName: string,
  abortController: AbortController = new AbortController(),
  origin: string = Config.ORCHESTRATOR_API_URL,
): Promise<ReleaseInstallResult> {
  const sseUrl = `${origin}/v1/apps/install?prepare=false`;
  const body = new FormData();
  body.append('file', archive, fileName);

  let result: ReleaseInstallResult | undefined;
  let failure: Error | undefined;

  const handlers: EventSourceHandlers = {
    onopen: undefined,
    onclose: undefined,
    onerror: (error: Error): void => {
      throw error;
    },
    onmessage: (event) => {
      if (result || failure || !event.data) return;
      if (event.event === StreamEventType.Done) {
        result = JSON.parse(event.data) as ReleaseInstallResult;
        abortController.abort();
      } else if (event.event === StreamEventType.Error) {
        const data = JSON.parse(event.data) as ErrorData;
        if (data.code === SERVER_CLOSED_ERROR_CODE) return;
        if (data.code === APP_ALREADY_EXISTS_SSE_CODE) {
          failure = new Error(RELEASE_ALREADY_INSTALLED_ERROR);
        } else {
          failure = new Error(data.message || data.code);
        }
        abortController.abort();
      }
    },
  };

  try {
    await putEventSource({ url: sseUrl, handlers, body, abortController });
  } catch (error) {
    if (!result && !failure) throw error;
  }

  if (failure) throw failure;
  if (!result) throw new Error('The release install ended without a result');
  return result;
}

// The response itself is the progress stream; `done` carries the prepared app.
export async function prepareAppV1Request(
  id: string,
  handlers: EventSourceHandlers,
  abortController?: AbortController,
  origin = Config.ORCHESTRATOR_API_URL,
): Promise<void> {
  const endpoint = `/v1/apps/${id}/prepare`;
  const sseUrl = `${origin}${endpoint}`;

  return putEventSource({ url: sseUrl, handlers, abortController });
}

export async function getBricksV1Request(
  origin: string = Config.ORCHESTRATOR_API_URL,
  query?: string,
): Promise<ListBrickResult> {
  const endpoint = query
    ? `/v1/bricks?query=${encodeURIComponent(query)}`
    : `/v1/bricks`;

  const response = await httpGet<ListBrickResult>({ url: origin, endpoint });

  if (!response) {
    throw new Error(
      `Call to "${endpoint}" did not respond with the expected result`,
    );
  }

  return {
    ...response,
    bricks: response.bricks?.map((brick) => mapBrickResponse(brick)),
  };
}

export async function getExamplesV1Request(
  origin: string = Config.ORCHESTRATOR_API_URL,
): Promise<ExampleCatalogResult> {
  const endpoint = `/v1/examples`;

  const response = await httpGet<ExampleCatalogResult>({
    url: origin,
    endpoint,
  });

  if (!response) {
    throw new Error(
      `Call to "${endpoint}" did not respond with the expected result`,
    );
  }

  return response;
}

export async function getBrickDetailsV1Request(
  id: string,
  origin: string = Config.ORCHESTRATOR_API_URL,
): Promise<BrickDetails> {
  const endpoint = `/v1/bricks/${id}`;

  const response = await httpGet<BrickDetails>({ url: origin, endpoint });

  if (!response) {
    throw new Error(
      `Call to "${endpoint}" did not respond with the expected result`,
    );
  }

  return mapBrickResponse(response);
}

export const BRICK_INSUFFICIENT_STORAGE_CODE = 'insufficient_storage';

// `status` is the HTTP status when the request failed before a stream opened;
// `code` is the code of an `error` event of the stream. `versions` are the
// versions a failed uninstall removed.
export interface BrickRequestErrorOptions {
  status?: number;
  code?: string;
  versions?: string[];
}

export class BrickRequestError extends Error {
  readonly status?: number;
  readonly code?: string;
  readonly versions?: string[];

  constructor(
    message: string,
    { status, code, versions }: BrickRequestErrorOptions = {},
  ) {
    super(message);
    this.name = 'BrickRequestError';
    this.status = status;
    this.code = code;
    this.versions = versions;
  }
}

async function readErrorDetails(res: Response): Promise<string> {
  try {
    const body = (await res.json()) as { details?: string };
    return body.details || `HTTP ${res.status}`;
  } catch {
    return `HTTP ${res.status}`;
  }
}

export interface BrickInstallProgress {
  // One stream reports several steps (the Brick archive, then each container
  // image), each with its own total.
  name?: string;
  current: number;
  total: number;
}

export interface BrickInstallResult {
  id: string;
  version: string;
  already_installed: boolean;
}

export interface InstallBrickV1Options {
  onProgress?: (progress: BrickInstallProgress) => void;
  // An abort stops the install; the promise rejects with an AbortError.
  signal?: AbortSignal;
}

// The response is the progress stream. It resolves with the `done` payload.
// Without a version, the CLI installs the latest one for the board.
export async function installBrickV1Request(
  id: string,
  version: string | undefined,
  { onProgress, signal }: InstallBrickV1Options = {},
  origin: string = Config.ORCHESTRATOR_API_URL,
): Promise<BrickInstallResult> {
  // An `abort` listener never fires for a signal that is already aborted.
  if (signal?.aborted) {
    throw new DOMException('The Brick install was stopped', 'AbortError');
  }
  const query = version ? `?version=${encodeURIComponent(version)}` : '';
  const sseUrl = `${origin}/v1/bricks/${id}${query}`;
  const abortController = new AbortController();
  const abortFromCaller = (): void => abortController.abort();
  signal?.addEventListener('abort', abortFromCaller);

  let result: BrickInstallResult | undefined;
  let failure: Error | undefined;

  const handlers: EventSourceHandlers = {
    onopen: async (res: Response): Promise<void> => {
      if (!res.ok) {
        failure = new BrickRequestError(await readErrorDetails(res), {
          status: res.status,
        });
        throw failure;
      }
    },
    // The stream ends after `done` or `error`; a close without either must not
    // reconnect, because a reconnect sends the install again.
    onclose: (): void => {
      throw new Error('The Brick install ended without a result');
    },
    onerror: (error: Error): void => {
      throw error;
    },
    onmessage: (event) => {
      if (result || failure || !event.data) {
        return;
      }
      if (event.event === StreamEventType.Progress) {
        const data = JSON.parse(event.data) as BrickInstallProgress;
        onProgress?.({
          name: data.name,
          current: data.current,
          total: data.total,
        });
      } else if (event.event === StreamEventType.Done) {
        result = JSON.parse(event.data) as BrickInstallResult;
        abortController.abort();
      } else if (event.event === StreamEventType.Error) {
        const data = JSON.parse(event.data) as ErrorData;
        if (data.code === SERVER_CLOSED_ERROR_CODE) {
          return;
        }
        failure = new BrickRequestError(data.message || data.code, {
          code: data.code,
        });
        abortController.abort();
      }
    },
  };

  try {
    await putEventSource({ url: sseUrl, handlers, abortController });
  } catch (error) {
    if (!result && !failure && !signal?.aborted) {
      throw error;
    }
  } finally {
    signal?.removeEventListener('abort', abortFromCaller);
  }

  if (result) {
    return result;
  }
  if (failure) {
    throw failure;
  }
  // fetch-event-source resolves, not rejects, when its signal aborts.
  if (signal?.aborted) {
    throw new DOMException('The Brick install was stopped', 'AbortError');
  }
  throw new Error('The Brick install ended without a result');
}

interface BrickUninstallErrorBody {
  details?: string;
  versions?: unknown;
}

// A raw request keeps wretch's default errorType, 'text': the body arrives in
// `error.text` and `error.json` stays unset.
const readUninstallErrorBody = (
  error: WretchError,
): BrickUninstallErrorBody | undefined => {
  try {
    const body: unknown = JSON.parse(error.text ?? '');
    return typeof body === 'object' && body !== null
      ? (body as BrickUninstallErrorBody)
      : undefined;
  } catch {
    return undefined;
  }
};

// Without a version, every installed version is uninstalled. A failure after
// some versions were removed is a 500 that lists them in `versions`.
export async function uninstallBrickV1Request(
  id: string,
  version?: string,
  origin: string = Config.ORCHESTRATOR_API_URL,
): Promise<BrickUninstallResult> {
  const query = version ? `?version=${encodeURIComponent(version)}` : '';
  const endpoint = `/v1/bricks/${id}${query}`;

  const response = await httpDeleteRaw({
    url: origin,
    endpoint,
    handleError: (error: WretchError): never => {
      const body = readUninstallErrorBody(error);
      const versions = Array.isArray(body?.versions)
        ? body.versions.filter(
            (version): version is string => typeof version === 'string',
          )
        : undefined;
      throw new BrickRequestError(body?.details || error.message, {
        status: error.status,
        versions,
      });
    },
  });

  if (!response) {
    throw new Error(
      `Call to "${endpoint}" did not respond with the expected result`,
    );
  }

  return (await response.json()) as BrickUninstallResult;
}

export async function getConfigV1Request(
  origin: string = Config.ORCHESTRATOR_API_URL,
): Promise<GetConfigResult> {
  const endpoint = `/v1/config`;

  const response = await httpGet<GetConfigResult>({ url: origin, endpoint });

  if (!response) {
    throw new Error(
      `Call to "${endpoint}" did not respond with the expected result`,
    );
  }

  return response;
}

export async function postAppStartStreamV1Request(
  id: string,
  handlers: EventSourceHandlers,
  abortController?: AbortController,
  origin = Config.ORCHESTRATOR_API_URL,
): Promise<void> {
  const endpoint = `/v1/apps/${id}/start`;
  const sseUrl = `${origin}${endpoint}`;

  return postEventSource({ url: sseUrl, handlers, abortController });
}

export async function postAppStopStreamV1Request(
  id: string,
  handlers: EventSourceHandlers,
  abortController?: AbortController,
  origin = Config.ORCHESTRATOR_API_URL,
): Promise<void> {
  const endpoint = `/v1/apps/${id}/stop`;
  const sseUrl = `${origin}${endpoint}`;

  return postEventSource({ url: sseUrl, handlers, abortController });
}

// The daemon decides from the changes made to the app whether it reloads in place or
// stops and starts the app again.
export async function postAppRestartStreamV1Request(
  id: string,
  handlers: EventSourceHandlers,
  abortController?: AbortController,
  origin = Config.ORCHESTRATOR_API_URL,
): Promise<void> {
  const endpoint = `/v1/apps/${id}/restart`;
  const sseUrl = `${origin}${endpoint}`;

  return postEventSource({ url: sseUrl, handlers, abortController });
}

export async function getAppStatusStreamV1Request(
  handlers: EventSourceHandlers,
  abortController?: AbortController,
  origin = Config.ORCHESTRATOR_API_URL,
): Promise<void> {
  const endpoint = `/v1/apps/events`;
  const sseUrl = `${origin}${endpoint}`;

  return getEventSource({ url: sseUrl, handlers, abortController });
}

export async function getAppLogsStreamV1Request(
  id: string,
  handlers: EventSourceHandlers,
  abortController?: AbortController,
  origin = Config.ORCHESTRATOR_API_URL,
): Promise<void> {
  // `app` is the legacy alias of `main`, kept for backward compatibility.
  const endpoint = `/v1/apps/${id}/logs?tail=1000&filter=main,bricks,app`;
  const sseUrl = `${origin}${endpoint}`;

  return getEventSource({ url: sseUrl, handlers, abortController });
}

// One stream for every build of every app. Each payload names its `build_id`,
// and the daemon drops events for a subscriber that falls behind, so the build
// request finishing is what ends a build.
export async function getAppBuildEventsStreamV1Request(
  handlers: EventSourceHandlers,
  abortController?: AbortController,
  origin = Config.ORCHESTRATOR_API_URL,
): Promise<void> {
  const sseUrl = `${origin}/v1/apps/build/events`;

  return getEventSource({ url: sseUrl, handlers, abortController });
}

export async function getSerialMonitorLogsStreamV1Request(
  handlers: WebSocketHandlers,
  origin = Config.ORCHESTRATOR_API_URL,
): Promise<WebSocket> {
  const endpoint = `/v1/monitor/ws`;
  const url = `${origin}${endpoint}`;

  return getWebSocket(url, handlers);
}

export async function getSystemResourcesStreamV1Request(
  handlers: EventSourceHandlers,
  abortController?: AbortController,
  origin = Config.ORCHESTRATOR_API_URL,
): Promise<void> {
  const endpoint = '/v1/system/resources';
  const sseUrl = `${origin}${endpoint}`;

  return getEventSource({ url: sseUrl, handlers, abortController });
}

export async function checkBoardUpdateV1Request(
  onlyArduino = true,
  origin: string = Config.ORCHESTRATOR_API_URL,
): Promise<UpdateCheckResult> {
  let endpoint = `/v1/system/update/check`;
  if (onlyArduino) {
    endpoint += '?only-arduino=true';
  }

  const response = await httpGetRaw({
    url: origin,
    endpoint,
    handleError: (error) => {
      throw error;
    },
  });

  if (response?.status === 204) {
    // No updatable packages found
    return { updates: null };
  }

  return response?.json() as UpdateCheckResult;
}

export async function getBoardUpdateLogsStreamV1Request(
  handlers: EventSourceHandlers,
  abortController?: AbortController,
  origin = Config.ORCHESTRATOR_API_URL,
): Promise<void> {
  const endpoint = `/v1/system/update/events`;
  const sseUrl = `${origin}${endpoint}`;

  return getEventSource({ url: sseUrl, handlers, abortController });
}

/**
 * @returns true if call is successful
 * false if call is request is failed
 * null if no packages updated
 */
export async function applyBoardUpdateV1Request(
  onlyArduino = true,
  origin: string = Config.ORCHESTRATOR_API_URL,
): Promise<boolean | null> {
  let endpoint = `/v1/system/update/apply`;
  if (onlyArduino) {
    endpoint += '?only-arduino=true';
  }

  const response = await httpPutRaw({
    url: origin,
    endpoint,
    handleError: (error: WretchError) => {
      throw error;
    },
  });

  return response?.status === 204 ? null : true;
}

export async function getVersionV1Request(
  origin: string = Config.ORCHESTRATOR_API_URL,
): Promise<string> {
  const endpoint = `/v1/version`;

  const response = await httpGet<Version>({ url: origin, endpoint });

  if (!response || !response.version) {
    throw new Error(
      `Call to "${endpoint}" did not respond with the expected result`,
    );
  }

  return response.version;
}

export async function getSystemPropertyKeysV1Request(
  origin: string = Config.ORCHESTRATOR_API_URL,
): Promise<SystemPropertyKeysResponse> {
  const endpoint = `/v1/properties`;

  const response = await httpGet<SystemPropertyKeysResponse>({
    url: origin,
    endpoint,
  });

  if (!response) {
    throw new Error(
      `Call to "${endpoint}" did not respond with the expected result`,
    );
  }

  // TODO: remove before merging, simulating R0/R1
  // if (JSON.parse('true')) {
  //   throw new Error(`Simulated error getProperties`);
  // }

  return response;
}

export async function getSystemPropertyV1Request(
  key: string,
  origin: string = Config.ORCHESTRATOR_API_URL,
): Promise<SystemPropertyValue> {
  const endpoint = `/v1/properties/${key}`;

  const response = await httpGetRaw({ url: origin, endpoint });

  if (!response) {
    throw new Error(
      `Call to "${endpoint}" did not respond with the expected result`,
    );
  }

  const result = await response.text();
  return result;
}

export async function upsertSystemPropertyV1Request(
  key: string,
  body: SystemPropertyValue,
  origin: string = Config.ORCHESTRATOR_API_URL,
): Promise<SystemPropertyValue> {
  const endpoint = `/v1/properties/${key}`;

  const response = await httpPutRaw({ url: origin, endpoint, body });

  if (!response) {
    throw new Error(
      `Call to "${endpoint}" did not respond with the expected result`,
    );
  }

  const result = await response.text();
  return result;
}

export async function deleteSystemPropertyV1Request(
  key: string,
  origin: string = Config.ORCHESTRATOR_API_URL,
): Promise<SystemPropertyValue> {
  const endpoint = `/v1/properties/${key}`;

  const response = await httpDeleteRaw({ url: origin, endpoint });

  if (!response) {
    throw new Error(
      `Call to "${endpoint}" did not respond with the expected result`,
    );
  }

  return response;
}

export async function getSketchLibrariesV1Request(
  params: ListLibrariesParams,
  origin: string = Config.ORCHESTRATOR_API_URL,
): Promise<LibraryListResponse> {
  const endpoint = `/v1/libraries`;

  const response = await httpGet<LibraryListResponse>({
    url: origin,
    endpoint,
    params: params.query,
  });

  if (!response) {
    throw new Error(
      `Call to "${endpoint}" did not respond with the expected result`,
    );
  }

  return response;
}

export async function getAppSketchLibrariesV1Request(
  appId: string,
  origin: string = Config.ORCHESTRATOR_API_URL,
): Promise<{ libraries: string[] }> {
  const endpoint = `/v1/apps/${appId}/sketch/libraries`;

  const response = await httpGet<{ libraries: string[] }>({
    url: origin,
    endpoint,
  });

  if (!response) {
    throw new Error(
      `Call to "${endpoint}" did not respond with the expected result`,
    );
  }

  return response;
}

export async function addAppSketchLibraryV1Request(
  appId: string,
  libRef: string,
  origin: string = Config.ORCHESTRATOR_API_URL,
): Promise<void> {
  const endpoint = `/v1/apps/${appId}/sketch/libraries/${libRef}`;

  const response = await httpPut({
    url: origin,
    endpoint,
    body: {},
    params: {
      add_deps: 'true',
    },
  });

  if (!response) {
    throw new Error(
      `Call to "${endpoint}" did not respond with the expected result`,
    );
  }
}

export async function deleteAppSketchLibraryV1Request(
  appId: string,
  libRef: string,
  origin: string = Config.ORCHESTRATOR_API_URL,
): Promise<void> {
  const endpoint = `/v1/apps/${appId}/sketch/libraries/${libRef}`;

  const response = await httpDelete({
    url: origin,
    endpoint,
    params: {
      remove_deps: 'true',
    },
  });

  if (!response) {
    throw new Error(
      `Call to "${endpoint}" did not respond with the expected result`,
    );
  }
}

export async function getAIModelsV1Request(
  origin: string = Config.ORCHESTRATOR_API_URL,
): Promise<AIModelsListResult> {
  const endpoint = `/v1/models`;

  const response = await httpGet<AIModelsListResult>({
    url: origin,
    endpoint,
  });

  if (!response) {
    throw new Error(
      `Call to "${endpoint}" did not respond with the expected result`,
    );
  }

  return response;
}

export async function installEIModelV1Request(
  apiKey: string,
  projectId: string,
  impulseId: string,
  origin: string = Config.ORCHESTRATOR_API_URL,
  abortController?: AbortController,
): Promise<AIModelItem> {
  const endpoint = `/v1/models/ei/projects/${projectId}`;
  const body = {
    impulse_id: parseInt(impulseId),
  };

  const response = await httpPut<AIModelItem>({
    url: origin,
    endpoint,
    body,
    headers: { 'x-api-key': apiKey },
    wretchOptions: { signal: abortController?.signal },
    handleError: (error) => {
      if (error.status === 507) {
        throw new Error('Insufficient space on the board.');
      }
      if (error.json && error.json.details) {
        throw new Error(error.json.details);
      }
      throw error;
    },
  });

  if (!response) {
    throw new Error(
      `Call to "${endpoint}" did not respond with the expected result`,
    );
  }

  return response;
}

export async function deleteAIModelV1Request(
  id: string,
  origin: string = Config.ORCHESTRATOR_API_URL,
  isForced?: boolean,
): Promise<void> {
  const endpoint = `/v1/models/${id}`;

  const response = await httpDelete({
    url: origin,
    endpoint,
    handleError: (error) => {
      if (error.json && error.json.details) {
        throw new Error(error.json.details);
      }
      throw error;
    },
    params: isForced ? { force: 'true' } : undefined,
  });

  if (!response) {
    throw new Error(
      `Call to "${endpoint}" did not respond with the expected result`,
    );
  }
}

// Installs a model the board's own list declares, naming it by id.
export async function installAIModelV1Request(
  id: string,
  handlers: EventSourceHandlers,
  abortController?: AbortController,
  origin = Config.ORCHESTRATOR_API_URL,
): Promise<void> {
  const endpoint = `/v1/models/${id}`;
  const sseUrl = `${origin}${endpoint}`;

  return putEventSource({ url: sseUrl, handlers, abortController });
}

// Downloads a model the board's list does not declare, from a Hugging Face source.
export async function downloadAIModelV1Request(
  source: string,
  handlers: EventSourceHandlers,
  abortController?: AbortController,
  origin = Config.ORCHESTRATOR_API_URL,
  mmprojUrl?: string,
): Promise<void> {
  const endpoint = `/v1/models`;
  const sseUrl = `${origin}${endpoint}`;

  const body: DownloadAIModelRequest = {
    model_url: source,
    mmproj_url: mmprojUrl,
  };

  return postEventSource({ url: sseUrl, handlers, body, abortController });
}
