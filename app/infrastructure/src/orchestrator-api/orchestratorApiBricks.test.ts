// @vitest-environment node
import { httpDeleteRaw, httpGet } from '../fetch';
import { EventSourceOptions, putEventSource } from '../fetch-event-source';
import {
  hasBrickVersionsApi,
  isBuiltinBrick,
  isIndexBrick,
  isLocalBrick,
  mapBrickResponse,
} from './mapper';
import {
  BrickRequestError,
  getBrickDetailsV1Request,
  getBricksV1Request,
  installBrickV1Request,
  uninstallBrickV1Request,
} from './orchestratorApi';
import { BrickListItem, StreamEventType } from './orchestratorApi.type';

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

describe('mapBrickResponse', () => {
  it('marks a built-in Brick installed, with no version', () => {
    expect(
      mapBrickResponse({ id: 'arduino:camera', source: 'builtin' }),
    ).toMatchObject({ status: 'installed', version: undefined });
  });

  it('marks a local Brick installed, with no version', () => {
    expect(mapBrickResponse({ id: 'sorter', source: 'local' })).toMatchObject({
      status: 'installed',
      version: undefined,
    });
  });

  it('takes the newest installed version of an index Brick', () => {
    expect(
      mapBrickResponse({
        id: 'acme:camera',
        source: 'index',
        versions: [
          { version: '1.2.0', installed: false },
          { version: '1.1.0', installed: true },
          { version: '1.0.0', installed: true },
        ],
      }),
    ).toMatchObject({ status: 'installed', version: '1.1.0' });
  });

  it('marks an index Brick with no installed version not installed, with the newest version', () => {
    expect(
      mapBrickResponse({
        id: 'acme:camera',
        source: 'index',
        versions: [{ version: '1.2.0' }, { version: '1.1.0' }],
      }),
    ).toMatchObject({ status: 'not-installed', version: '1.2.0' });
  });

  it('keeps what an older CLI sends, which has no source', () => {
    const brick: BrickListItem = {
      id: 'arduino:camera',
      author: 'Arduino',
      status: 'not_installed',
    };
    expect(mapBrickResponse(brick)).toBe(brick);
  });
});

describe('hasBrickVersionsApi', () => {
  it('is true when the CLI sends a source', () => {
    expect(hasBrickVersionsApi({ source: 'builtin' })).toBe(true);
  });

  it('is false for a CLI before v0.15.0', () => {
    expect(hasBrickVersionsApi({})).toBe(false);
  });
});

describe('Brick source helpers', () => {
  it.each([
    ['source builtin', { source: 'builtin' as const }, [true, false, false]],
    ['source local', { source: 'local' as const }, [false, true, false]],
    ['source index', { source: 'index' as const }, [false, false, true]],
    [
      'source index with author App',
      { source: 'index' as const, author: 'App' },
      [false, false, true],
    ],
    [
      'source local with author Arduino',
      { source: 'local' as const, author: 'Arduino' },
      [false, true, false],
    ],
    [
      'source local with author acme',
      { source: 'local' as const, author: 'acme' },
      [false, true, false],
    ],
    ['author Arduino', { author: 'Arduino' }, [true, false, false]],
    ['author App', { author: 'App' }, [false, true, false]],
    ['author acme', { author: 'acme' }, [false, false, true]],
    ['no source and no author', {}, [false, false, true]],
    ['no Brick', undefined, [false, false, false]],
  ])('%s', (_label, brick, [builtin, local, index]) => {
    expect(isBuiltinBrick(brick)).toBe(builtin);
    expect(isLocalBrick(brick)).toBe(local);
    expect(isIndexBrick(brick)).toBe(index);
  });
});

describe('getBricksV1Request', () => {
  it('lists every Brick without a query', async () => {
    vi.mocked(httpGet).mockResolvedValue({ bricks: [] });
    await getBricksV1Request(ORIGIN);
    expect(httpGet).toHaveBeenCalledWith({
      url: ORIGIN,
      endpoint: '/v1/bricks',
    });
  });

  it('sends the search text encoded in `query`', async () => {
    vi.mocked(httpGet).mockResolvedValue({ bricks: [] });
    await getBricksV1Request(ORIGIN, 'air & sound');
    expect(httpGet).toHaveBeenCalledWith({
      url: ORIGIN,
      endpoint: '/v1/bricks?query=air%20%26%20sound',
    });
  });
});

describe('getBrickDetailsV1Request', () => {
  it('keeps the license and repo_url that CLI 0.15.0 sends', async () => {
    vi.mocked(httpGet).mockResolvedValue({
      id: 'acme:audio',
      source: 'index',
      license: 'MPL-2.0',
      repo_url: 'https://github.com/acme/audio',
      versions: [{ version: '1.0.0', installed: true }],
    });
    // Property access, not toMatchObject: tsc fails if BrickDetails
    // stops declaring a field under the name the CLI sends.
    const { license, repo_url } = await getBrickDetailsV1Request(
      'acme:audio',
      ORIGIN,
    );
    expect(license).toBe('MPL-2.0');
    expect(repo_url).toBe('https://github.com/acme/audio');
  });
});

describe('installBrickV1Request', () => {
  it('puts the version in the query and reports progress until done', async () => {
    stream(
      {
        event: StreamEventType.Progress,
        data: {
          name: 'acme:camera@1.1.0',
          current: 5,
          total: 10,
          progress: 50,
        },
      },
      {
        event: StreamEventType.Done,
        data: { id: 'acme:camera', version: '1.1.0', already_installed: false },
      },
    );
    const onProgress = vi.fn();

    await expect(
      installBrickV1Request('acme:camera', '1.1.0', { onProgress }, ORIGIN),
    ).resolves.toEqual({
      id: 'acme:camera',
      version: '1.1.0',
      already_installed: false,
    });
    expect(vi.mocked(putEventSource).mock.calls[0][0].url).toBe(
      `${ORIGIN}/v1/bricks/acme:camera?version=1.1.0`,
    );
    expect(onProgress).toHaveBeenCalledWith({
      name: 'acme:camera@1.1.0',
      current: 5,
      total: 10,
    });
  });

  it('rejects a stream error with its code', async () => {
    stream({
      event: StreamEventType.Error,
      data: { code: 'insufficient_storage', message: 'no space left' },
    });

    const error = await installBrickV1Request(
      'acme:camera',
      undefined,
      {},
      ORIGIN,
    ).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(BrickRequestError);
    expect(error).toMatchObject({
      message: 'no space left',
      code: 'insufficient_storage',
    });
  });

  it('rejects with an AbortError when the caller aborts', async () => {
    const controller = new AbortController();
    vi.mocked(putEventSource).mockImplementation(async () => {
      controller.abort();
    });

    await expect(
      installBrickV1Request(
        'acme:camera',
        undefined,
        { signal: controller.signal },
        ORIGIN,
      ),
    ).rejects.toMatchObject({ name: 'AbortError' });
  });

  it('sends no install when the signal is already aborted', async () => {
    vi.mocked(putEventSource).mockClear();
    const controller = new AbortController();
    controller.abort();

    await expect(
      installBrickV1Request(
        'acme:camera',
        '1.1.0',
        { signal: controller.signal },
        ORIGIN,
      ),
    ).rejects.toMatchObject({ name: 'AbortError' });
    expect(putEventSource).not.toHaveBeenCalled();
  });
});

describe('uninstallBrickV1Request', () => {
  it('returns the uninstalled versions', async () => {
    const body = { id: 'acme:camera', versions: ['1.0.0'], warnings: [] };
    vi.mocked(httpDeleteRaw).mockResolvedValue({
      json: async () => body,
    } as unknown as Response);

    await expect(
      uninstallBrickV1Request('acme:camera', '1.0.0', ORIGIN),
    ).resolves.toEqual(body);
    expect(vi.mocked(httpDeleteRaw).mock.calls[0][0].endpoint).toBe(
      '/v1/bricks/acme:camera?version=1.0.0',
    );
  });

  it('rejects a refused uninstall with the status and the details', async () => {
    vi.mocked(httpDeleteRaw).mockImplementation(async ({ handleError }) => {
      handleError?.({
        status: 409,
        text: JSON.stringify({ details: 'brick in use: stop the app first' }),
        message: '',
      } as never);
    });

    await expect(
      uninstallBrickV1Request('acme:camera', undefined, ORIGIN),
    ).rejects.toMatchObject({
      status: 409,
      message: 'brick in use: stop the app first',
    });
  });

  it('rejects a failed uninstall with the versions it removed', async () => {
    vi.mocked(httpDeleteRaw).mockImplementation(async ({ handleError }) => {
      handleError?.({
        status: 500,
        text: JSON.stringify({
          details: 'removing images: disk error',
          versions: ['1.0.0'],
        }),
        message: '',
      } as never);
    });

    await expect(
      uninstallBrickV1Request('acme:camera', undefined, ORIGIN),
    ).rejects.toMatchObject({
      status: 500,
      message: 'removing images: disk error',
      versions: ['1.0.0'],
    });
  });

  it('leaves versions unset when the body has none', async () => {
    vi.mocked(httpDeleteRaw).mockImplementation(async ({ handleError }) => {
      handleError?.({
        status: 500,
        text: JSON.stringify({ details: 'disk error' }),
        message: '',
      } as never);
    });

    const error = await uninstallBrickV1Request(
      'acme:camera',
      undefined,
      ORIGIN,
    ).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(BrickRequestError);
    expect((error as BrickRequestError).versions).toBeUndefined();
  });

  it('rejects with the raw text when the body is not JSON', async () => {
    vi.mocked(httpDeleteRaw).mockImplementation(async ({ handleError }) => {
      handleError?.({
        status: 502,
        text: 'Bad Gateway',
        message: 'Bad Gateway',
      } as never);
    });

    await expect(
      uninstallBrickV1Request('acme:camera', undefined, ORIGIN),
    ).rejects.toMatchObject({ status: 502, message: 'Bad Gateway' });
  });
});
