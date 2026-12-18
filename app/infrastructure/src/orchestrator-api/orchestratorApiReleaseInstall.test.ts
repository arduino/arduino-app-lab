// @vitest-environment node
import { EventSourceOptions, putEventSource } from '../fetch-event-source';
import {
  installAppReleaseV1Request,
  RELEASE_ALREADY_INSTALLED_ERROR,
} from './orchestratorApi';
import { StreamEventType } from './orchestratorApi.type';

vi.mock('../fetch', () => ({
  httpDelete: vi.fn(),
  httpDeleteRaw: vi.fn(),
  httpGet: vi.fn(),
  httpGetRaw: vi.fn(),
  httpPatch: vi.fn(),
  httpPatchRaw: vi.fn(),
  httpPost: vi.fn(),
  httpPostRaw: vi.fn(),
  httpPut: vi.fn(),
  httpPutRaw: vi.fn(),
}));

vi.mock('../fetch-event-source', () => ({
  getEventSource: vi.fn(),
  postEventSource: vi.fn(),
  putEventSource: vi.fn(),
  SERVER_CLOSED_ERROR_CODE: 'SERVER_CLOSED',
}));

vi.mock('../websocket', () => ({
  getWebSocket: vi.fn(),
}));

const ORIGIN = 'http://localhost:8800';

// Delivers the events to the request's handlers the way the daemon streams them.
const stream = (...events: { event: string; data: object }[]): void => {
  vi.mocked(putEventSource).mockImplementation(
    async ({ handlers }: EventSourceOptions): Promise<void> => {
      for (const { event, data } of events) {
        handlers.onmessage?.({
          id: '',
          event,
          data: JSON.stringify(data),
        });
      }
    },
  );
};

const install = (): Promise<unknown> =>
  installAppReleaseV1Request(
    new Blob(['archive']),
    'blink.ard',
    new AbortController(),
    ORIGIN,
  );

describe('installAppReleaseV1Request', () => {
  it('resolves with the done payload', async () => {
    stream({
      event: StreamEventType.Done,
      data: { id: 'app-1', name: 'Blink' },
    });

    await expect(install()).resolves.toEqual({ id: 'app-1', name: 'Blink' });
  });

  it('rejects an already installed release with its own error code', async () => {
    stream({
      event: StreamEventType.Error,
      data: {
        code: 'app_already_exists',
        message: 'app already exists: blink is already installed',
      },
    });

    await expect(install()).rejects.toThrow(RELEASE_ALREADY_INSTALLED_ERROR);
  });

  it('rejects any other daemon error with its message', async () => {
    stream({
      event: StreamEventType.Error,
      data: { code: 'INTERNAL_SERVER_ERROR', message: 'disk is read-only' },
    });

    await expect(install()).rejects.toThrow('disk is read-only');
  });
});
