import {
  type addAppBrickV1Request,
  type getAppDetailV1Request,
  type getBrickDetailsV1Request,
  type installBrickV1Request,
  type uninstallBrickV1Request,
  BrickRequestError,
} from '@cloud-editor-mono/infrastructure';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const ORIGIN = 'http://localhost:8800';

const { app, files, api } = vi.hoisted(() => ({
  app: { GetOrchestratorURL: vi.fn(async () => 'http://localhost:8800') },
  files: { getAppFileContent: vi.fn() },
  api: {
    addAppBrickV1Request: vi.fn<typeof addAppBrickV1Request>(async () => true),
    getAppDetailV1Request: vi.fn<typeof getAppDetailV1Request>(async () => ({
      id: 'app-1',
      name: 'Garden',
      status: 'stopped',
      path: '/apps/garden',
    })),
    getBrickDetailsV1Request: vi.fn<typeof getBrickDetailsV1Request>(),
    installBrickV1Request: vi.fn<typeof installBrickV1Request>(async () => ({
      id: 'acme:camera',
      version: '1.1.0',
      already_installed: false,
    })),
    uninstallBrickV1Request: vi.fn<typeof uninstallBrickV1Request>(
      async () => ({ id: 'acme:camera', versions: [], warnings: [] }),
    ),
  },
}));

vi.mock('../../wailsjs/go/app/App', () => app);
vi.mock('./arduinoAppFilesService.impl.standalone', () => files);
vi.mock('@cloud-editor-mono/infrastructure', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  ...api,
}));

import {
  getAppBrickVersion,
  getBrickReleases,
  installBrickVersion,
  setAppBrickVersion,
  uninstallBrick,
} from './orchestratorService.impl.standalone';

// As CLI 0.15.0 writes a pinned Brick.
const APP_YAML = `name: Garden
bricks:
  - acme:camera:
      version: 1.0.0
      variables:
        RESOLUTION: hd
`;

const withVersions = (
  versions: {
    version: string;
    installed: boolean;
    size?: number;
    orphan?: boolean;
  }[],
): void => {
  api.getBrickDetailsV1Request.mockResolvedValue({
    id: 'acme:camera',
    versions,
  });
};

describe('orchestratorService (standalone), Brick versions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    files.getAppFileContent.mockResolvedValue(APP_YAML);
  });

  it('lists the releases with their size and no date or Apps', async () => {
    withVersions([
      { version: '1.1.0', installed: false, size: 2048 },
      { version: '1.0.0', installed: true, size: 1024 },
    ]);

    await expect(getBrickReleases('acme:camera')).resolves.toStrictEqual([
      { version: '1.1.0', installed: false, sizeBytes: 2048 },
      { version: '1.0.0', installed: true, sizeBytes: 1024 },
    ]);
  });

  it('passes on the orphan flag of a release its author removed', async () => {
    withVersions([
      { version: '1.1.0', installed: false, size: 2048, orphan: false },
      { version: '1.0.0', installed: true, orphan: true },
    ]);

    await expect(getBrickReleases('acme:camera')).resolves.toStrictEqual([
      { version: '1.1.0', installed: false, sizeBytes: 2048, orphan: false },
      { version: '1.0.0', installed: true, sizeBytes: undefined, orphan: true },
    ]);
  });

  it('leaves the size undefined for a release no longer in the index', async () => {
    withVersions([
      { version: '1.1.0', installed: false, size: 2048 },
      { version: '0.9.0', installed: true },
    ]);

    const releases = await getBrickReleases('acme:camera');

    expect(releases[1]).toEqual({ version: '0.9.0', installed: true });
    expect(releases[1].sizeBytes).toBeUndefined();
  });

  it('reads the pin from app.yaml', async () => {
    await expect(getAppBrickVersion('app-1', 'acme:camera')).resolves.toEqual({
      mode: 'pinned',
      version: '1.0.0',
    });
    expect(files.getAppFileContent).toHaveBeenCalledWith(
      '/apps/garden/app.yaml',
    );
  });

  it('pins an installed version and sends the variables of app.yaml again', async () => {
    withVersions([
      { version: '1.1.0', installed: true },
      { version: '1.0.0', installed: true },
    ]);

    await setAppBrickVersion('app-1', 'acme:camera', {
      mode: 'pinned',
      version: '1.1.0',
    });

    expect(api.installBrickV1Request).not.toHaveBeenCalled();
    expect(api.addAppBrickV1Request).toHaveBeenCalledWith(
      'app-1',
      'acme:camera',
      { version: '1.1.0', variables: { RESOLUTION: 'hd' } },
      ORIGIN,
    );
  });

  it('installs a version that is not on the board before pinning it', async () => {
    withVersions([
      { version: '1.1.0', installed: false },
      { version: '1.0.0', installed: true },
    ]);

    await setAppBrickVersion('app-1', 'acme:camera', {
      mode: 'pinned',
      version: '1.1.0',
    });

    expect(api.installBrickV1Request).toHaveBeenCalledWith(
      'acme:camera',
      '1.1.0',
      expect.anything(),
      ORIGIN,
    );
    expect(api.addAppBrickV1Request).toHaveBeenCalled();
  });

  it('unpins with an empty version', async () => {
    await setAppBrickVersion('app-1', 'acme:camera', { mode: 'latest' });

    expect(api.addAppBrickV1Request).toHaveBeenCalledWith(
      'app-1',
      'acme:camera',
      { version: '', variables: { RESOLUTION: 'hd' } },
      ORIGIN,
    );
  });

  it('reports the versions a failed uninstall kept', async () => {
    withVersions([
      { version: '1.1.0', installed: true },
      { version: '1.0.0', installed: true },
    ]);
    api.uninstallBrickV1Request.mockRejectedValue(
      new BrickRequestError('disk error', {
        status: 500,
        versions: ['1.1.0'],
      }),
    );

    await expect(uninstallBrick('acme:camera')).resolves.toEqual({
      failed: ['1.0.0'],
    });
  });

  it('rejects an uninstall that removed nothing', async () => {
    withVersions([{ version: '1.0.0', installed: true }]);
    const inUse = new BrickRequestError('brick in use', { status: 409 });
    api.uninstallBrickV1Request.mockRejectedValue(inUse);

    await expect(uninstallBrick('acme:camera')).rejects.toBe(inUse);
  });

  it('reports the image pull and not the archive download', async () => {
    // The byte counts CLI v0.15.0-rc.2 sent for ambient_labs:ambient_light 1.2.1.
    api.installBrickV1Request.mockImplementationOnce(
      async (_id, _version, { onProgress } = {}) => {
        onProgress?.({
          name: 'acme:camera@1.1.0',
          current: 10163,
          total: 10163,
        });
        onProgress?.({
          name: 'Pulling image 1/1 (eclipse-mosquitto:2.0.22)',
          current: 101494,
          total: 7718371,
        });
        onProgress?.({
          name: 'Pulling image 1/1 (eclipse-mosquitto:2.0.22)',
          current: 7718371,
          total: 7718371,
        });
        return {
          id: 'acme:camera',
          version: '1.1.0',
          already_installed: false,
        };
      },
    );
    const onProgress = vi.fn();

    await installBrickVersion('acme:camera', '1.1.0', { onProgress });

    expect(onProgress.mock.calls).toEqual([
      [{ receivedBytes: 101494, totalBytes: 7718371 }],
      [{ receivedBytes: 7718371, totalBytes: 7718371 }],
    ]);
  });

  it('retries the given versions one by one', async () => {
    api.uninstallBrickV1Request
      .mockResolvedValueOnce({
        id: 'acme:camera',
        versions: ['1.1.0'],
        warnings: [],
      })
      .mockRejectedValueOnce(
        new BrickRequestError('disk error', { status: 500 }),
      );

    await expect(
      uninstallBrick('acme:camera', ['1.1.0', '1.0.0']),
    ).resolves.toEqual({ failed: ['1.0.0'] });
  });

  it('logs the images the CLI could not remove', async () => {
    withVersions([{ version: '1.0.0', installed: true }]);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    api.uninstallBrickV1Request.mockResolvedValueOnce({
      id: 'acme:camera',
      versions: ['1.0.0'],
      warnings: ['failed to remove image acme/camera:1.0.0: image is in use'],
    });

    await expect(uninstallBrick('acme:camera')).resolves.toEqual({
      failed: [],
    });
    expect(warn).toHaveBeenCalledWith(
      'Uninstalling acme:camera left an image on the board: failed to remove image acme/camera:1.0.0: image is in use',
    );
    warn.mockRestore();
  });
});
