import {
  AppBrickVersion,
  BrickRelease,
  getBrickReleases,
  MockOrchestratorService,
  OrchestratorService,
  setOrchestratorService,
} from '@cloud-editor-mono/domain/src/services/services-by-app/app-lab';
import { BrickRequestError } from '@cloud-editor-mono/infrastructure';
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
} from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { ReactElement, ReactNode } from 'react';
import { IntlProvider } from 'react-intl';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { BoardScopedQuery } from '../boardScopedQuery';
import { sendAppLabNotification } from '../features/notifications';
import {
  BoardConfigurationContext,
  BoardConfigurationContextValue,
} from '../providers/board-configuration/boardConfigurationContext';
import {
  toBrickVersionRows,
  useAppBrickVersions,
  useBrickVersions,
  useInstallBrick,
} from './useBrickVersions';

vi.mock('../features/notifications', () => ({
  sendAppLabNotification: vi.fn(),
}));

const notify = vi.mocked(sendAppLabNotification);

const BRICK_ID = 'arduino:camera';
const APP = { id: 'app-1', name: 'Plant moisture alerts', isReadOnly: false };

type VersionsService = Pick<
  OrchestratorService,
  | 'isBrickVersionsAvailable'
  | 'getBrickReleases'
  | 'installBrickVersion'
  | 'uninstallBrickVersion'
  | 'uninstallBrick'
  | 'getAppBrickVersion'
  | 'setAppBrickVersion'
>;

const injectVersionsService = (service: VersionsService): void =>
  setOrchestratorService({ ...MockOrchestratorService, ...service });

let queryClient: QueryClient;
let failing: string[] = [];

// The versions API as CLI v0.15.0-rc.2 shapes it: versions with an installed
// flag, newest first, and no date, size or Apps. The two newest start
// installed. Each version in `failingUninstalls` fails its first uninstall
// through uninstallBrick.
const createFakeVersionsService = ({
  delayMs = 0,
  failingUninstalls = (): string[] => [],
}: {
  delayMs?: number;
  failingUninstalls?: () => string[];
} = {}): VersionsService => {
  const installed = new Map([
    ['0.4.0', true],
    ['0.3.2', true],
    ['0.3.1', false],
    ['0.3.0', false],
  ]);
  const pins = new Map<string, string>();
  const failedOnce = new Set<string>();
  const wait = (): Promise<void> =>
    new Promise((resolve) => setTimeout(resolve, delayMs));
  return {
    isBrickVersionsAvailable: () => true,
    getBrickReleases: async (): Promise<BrickRelease[]> => {
      await wait();
      return [...installed].map(([version, isInstalled]) => ({
        version,
        installed: isInstalled,
      }));
    },
    installBrickVersion: async (_brickId, version, options): Promise<void> => {
      options?.onProgress?.({ receivedBytes: 0, totalBytes: 1 });
      await wait();
      installed.set(version ?? '0.4.0', true);
      options?.onProgress?.({ receivedBytes: 1, totalBytes: 1 });
    },
    uninstallBrickVersion: async (_brickId, version): Promise<void> => {
      await wait();
      installed.set(version, false);
    },
    uninstallBrick: async (
      _brickId,
      versions,
    ): Promise<{ failed: string[] }> => {
      await wait();
      const failed: string[] = [];
      installed.forEach((isInstalled, version) => {
        if (!isInstalled || (versions && !versions.includes(version))) {
          return;
        }
        if (failingUninstalls().includes(version) && !failedOnce.has(version)) {
          failedOnce.add(version);
          failed.push(version);
          return;
        }
        installed.set(version, false);
      });
      return { failed };
    },
    getAppBrickVersion: async (appId): Promise<AppBrickVersion> => {
      await wait();
      const version = pins.get(appId);
      return version ? { mode: 'pinned', version } : { mode: 'latest' };
    },
    setAppBrickVersion: async (appId, _brickId, choice): Promise<void> => {
      await wait();
      if (choice.mode === 'latest') {
        pins.delete(appId);
        return;
      }
      pins.set(appId, choice.version);
    },
  };
};

const wrapper = ({ children }: { children: ReactNode }): ReactElement => (
  <IntlProvider locale="en">
    <QueryClientProvider client={queryClient}>
      <BoardConfigurationContext.Provider
        value={{ boardName: 'Kitchen board' } as BoardConfigurationContextValue}
      >
        {children}
      </BoardConfigurationContext.Provider>
    </QueryClientProvider>
  </IntlProvider>
);

beforeEach(() => {
  queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  failing = [];
  notify.mockClear();
  injectVersionsService(
    createFakeVersionsService({ failingUninstalls: () => failing }),
  );
});

const renderVersions = (
  app?: typeof APP,
): ReturnType<typeof renderHook<ReturnType<typeof useBrickVersions>, void>> =>
  renderHook(
    () =>
      useBrickVersions({
        brickId: BRICK_ID,
        brickName: 'Camera',
        enabled: true,
        hasReleases: true,
        app,
      }),
    { wrapper },
  );

const lastToast = (): Parameters<typeof sendAppLabNotification>[0] =>
  notify.mock.calls[notify.mock.calls.length - 1][0];

describe('useBrickVersions', () => {
  it('maps the releases to rows and reports the Brick as installed', async () => {
    const { result } = renderVersions();

    await waitFor(() => expect(result.current.versions?.rows).toHaveLength(4));
    expect(result.current.isInstalled).toBe(true);
    expect(result.current.versions?.rows[0]).toEqual({
      version: '0.4.0',
      sizeBytes: undefined,
      isLatest: true,
      isInstalled: true,
      isOrphan: false,
    });
    expect(result.current.versions?.app).toBeUndefined();
  });

  it('splits the Apps of a release into pinned and on Latest', () => {
    const [latest, older] = toBrickVersionRows([
      {
        version: '0.4.0',
        installed: true,
        usedBy: [{ id: 'app-1', name: 'Garden' }],
        usedByLatest: [{ id: 'app-1', name: 'Garden' }],
      },
      {
        version: '0.3.2',
        installed: true,
        usedBy: [{ id: 'app-2', name: 'Kitchen' }],
        usedByLatest: [],
      },
    ]);

    expect(latest).toMatchObject({
      pinnedBy: [],
      usedByLatest: ['Garden'],
      usedByAppCount: 1,
    });
    expect(older).toMatchObject({
      pinnedBy: ['Kitchen'],
      usedByLatest: [],
      usedByAppCount: 1,
    });
  });

  it('marks the newest installed version as Latest', () => {
    const rows = toBrickVersionRows([
      { version: '0.5.0', installed: false },
      { version: '0.4.0', installed: true },
      { version: '0.3.2', installed: true },
    ]);

    expect(rows.map((row) => row.isLatest)).toEqual([false, true, false]);
  });

  it('marks the newest release as Latest when no version is installed', () => {
    const rows = toBrickVersionRows([
      { version: '0.5.0', installed: false },
      { version: '0.4.0', installed: false },
    ]);

    expect(rows.map((row) => row.isLatest)).toEqual([true, false]);
  });

  it('gives an App on Latest the newest installed version', async () => {
    const { result } = renderVersions(APP);
    await waitFor(() => expect(result.current.versions?.rows).toHaveLength(4));

    await act(() => result.current.versions!.uninstall('0.4.0'));

    await waitFor(() =>
      expect(result.current.versions?.app?.usedVersion).toBe('0.3.2'),
    );
  });

  it('marks a release its author removed', () => {
    const [kept, removed, unknown] = toBrickVersionRows([
      { version: '0.4.0', installed: true, orphan: false },
      { version: '0.3.1', installed: true, orphan: true },
      { version: '0.3.0', installed: true },
    ]);

    expect(kept.isOrphan).toBe(false);
    expect(removed.isOrphan).toBe(true);
    expect(unknown.isOrphan).toBe(false);
  });

  it('counts an App with no name as using the version', () => {
    const [row] = toBrickVersionRows([
      {
        version: '0.4.0',
        sizeBytes: 1,
        installed: true,
        usedBy: [{ id: 'app-1' }],
        usedByLatest: [],
      },
    ]);

    expect(row.pinnedBy).toEqual([]);
    expect(row.usedByAppCount).toBe(1);
  });

  it('gives nothing when disabled', () => {
    const { result } = renderHook(
      () =>
        useBrickVersions({
          brickId: BRICK_ID,
          enabled: false,
          hasReleases: true,
        }),
      { wrapper },
    );

    expect(result.current.versions).toBeUndefined();
    expect(result.current.isInstalled).toBeUndefined();
  });

  it('installs a version and says so', async () => {
    const { result } = renderVersions();
    await waitFor(() => expect(result.current.versions?.rows).toHaveLength(4));

    await act(() => result.current.versions!.install('0.3.1'));

    await waitFor(() =>
      expect(
        result.current.versions?.rows.find((row) => row.version === '0.3.1')
          ?.isInstalled,
      ).toBe(true),
    );
    expect(lastToast()).toMatchObject({
      message: '“Camera” 0.3.1 installed',
      variant: 'success',
    });
  });

  it('says a version is installed when its row is, before the Bricks list refetch ends', async () => {
    let listCalls = 0;
    let finishListRefetch = (): void => undefined;
    const { result } = renderHook(
      () => {
        useQuery({
          queryKey: [BoardScopedQuery.LIST_BRICKS],
          queryFn: (): Promise<string[]> => {
            listCalls += 1;
            if (listCalls === 1) {
              return Promise.resolve([]);
            }
            return new Promise((resolve) => {
              finishListRefetch = (): void => resolve([]);
            });
          },
        });
        return useBrickVersions({
          brickId: BRICK_ID,
          brickName: 'Camera',
          enabled: true,
          hasReleases: true,
        });
      },
      { wrapper },
    );
    await waitFor(() => expect(result.current.versions?.rows).toHaveLength(4));

    let installed = false;
    act(() => {
      void result.current.versions!.install('0.3.1').then(() => {
        installed = true;
      });
    });

    await waitFor(() =>
      expect(
        result.current.versions?.rows.find((row) => row.version === '0.3.1')
          ?.isInstalled,
      ).toBe(true),
    );
    await waitFor(() =>
      expect(lastToast()).toMatchObject({
        message: '“Camera” 0.3.1 installed',
      }),
    );
    expect(listCalls).toBe(2);
    expect(installed).toBe(false);

    await act(async () => finishListRefetch());
    await waitFor(() => expect(installed).toBe(true));
    expect(notify).toHaveBeenCalledTimes(1);
  });

  it('refetches the App Bricks after an install and after an uninstall', async () => {
    const { result } = renderVersions();
    await waitFor(() => expect(result.current.versions?.rows).toHaveLength(4));
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
    const appBricksCalls = (): number =>
      invalidate.mock.calls.filter(
        ([filters]) => filters?.queryKey?.[0] === BoardScopedQuery.APP_BRICKS,
      ).length;

    await act(() => result.current.versions!.install('0.3.1'));
    expect(appBricksCalls()).toBe(1);

    await act(() => result.current.versions!.uninstall('0.3.1'));
    expect(appBricksCalls()).toBe(2);
  });

  it('reports the Brick uninstalled after its last version', async () => {
    const { result } = renderVersions();
    await waitFor(() => expect(result.current.versions?.rows).toHaveLength(4));

    await act(() => result.current.versions!.uninstall('0.3.2'));
    expect(lastToast().message).toBe('“Camera” 0.3.2 uninstalled');
    await waitFor(() =>
      expect(
        result.current.versions?.rows.filter((row) => row.isInstalled),
      ).toHaveLength(1),
    );

    await act(() => result.current.versions!.uninstall('0.4.0'));
    expect(lastToast().message).toBe('“Camera” uninstalled from Kitchen board');
    await waitFor(() => expect(result.current.isInstalled).toBe(false));
  });

  it('warns on a partial failure and retries only the failed versions', async () => {
    failing = ['0.3.2'];
    const { result } = renderVersions();
    await waitFor(() => expect(result.current.versions?.rows).toHaveLength(4));

    await act(() => result.current.versions!.uninstallBrick!());

    const toast = lastToast();
    expect(toast).toMatchObject({
      message:
        'Couldn’t uninstall version 0.3.2 of “Camera”. The other versions were uninstalled.',
      variant: 'warning',
      duration: 10000,
    });
    await waitFor(() =>
      expect(
        result.current.versions?.rows
          .filter((row) => row.isInstalled)
          .map((row) => row.version),
      ).toEqual(['0.3.2']),
    );
    expect(result.current.isInstalled).toBe(true);

    const dismiss = vi.fn();
    act(() => toast.actions?.[0].onClick({ dismiss }));
    expect(dismiss).toHaveBeenCalledOnce();
    await waitFor(() => expect(result.current.isInstalled).toBe(false));
    expect(lastToast().message).toBe('“Camera” uninstalled from Kitchen board');
  });

  describe('when a running App uses the Brick', () => {
    const IN_USE = new BrickRequestError(
      'brick in use: arduino:camera@0.4.0 is used by the app at /home/arduino/ArduinoApps/garden, stop the app first',
      { status: 409 },
    );

    beforeEach(() => {
      const service = createFakeVersionsService();
      injectVersionsService({
        ...service,
        uninstallBrickVersion: () => Promise.reject(IN_USE),
        uninstallBrick: () => Promise.reject(IN_USE),
      });
    });

    const renderWithRunningApp = (runningApp?: {
      name: string;
      open: () => void;
    }): ReturnType<
      typeof renderHook<ReturnType<typeof useBrickVersions>, void>
    > =>
      renderHook(
        () =>
          useBrickVersions({
            brickId: BRICK_ID,
            brickName: 'Camera',
            enabled: true,
            hasReleases: true,
            runningApp,
          }),
        { wrapper },
      );

    it.each([
      ['a version', '0.4.0'],
      ['the whole Brick', undefined],
    ])(
      'names the running App and offers Go to App when uninstalling %s fails',
      async (_label, version) => {
        const open = vi.fn();
        const { result } = renderWithRunningApp({ name: 'Garden', open });
        await waitFor(() =>
          expect(result.current.versions?.rows).toHaveLength(4),
        );

        const versions = result.current.versions!;
        const run = (): Promise<void> =>
          version ? versions.uninstall(version) : versions.uninstallBrick!();
        // Resolving closes the confirm dialog.
        await act(() => expect(run()).resolves.toBeUndefined());

        expect(notify).toHaveBeenCalledOnce();
        const toast = lastToast();
        expect(toast).toMatchObject({
          message:
            'Couldn’t uninstall “Camera”. “Garden” is running and uses it',
          variant: 'error',
          duration: 10000,
        });
        expect(toast.actions?.map((action) => action.text)).toEqual([
          'Go to App',
        ]);
        const dismiss = vi.fn();
        act(() => toast.actions?.[0].onClick({ dismiss }));
        expect(dismiss).toHaveBeenCalledOnce();
        expect(open).toHaveBeenCalledOnce();
      },
    );

    it('shows no action when no App is running', async () => {
      const { result } = renderWithRunningApp();
      await waitFor(() =>
        expect(result.current.versions?.rows).toHaveLength(4),
      );

      await act(() =>
        expect(
          result.current.versions!.uninstall('0.4.0'),
        ).resolves.toBeUndefined(),
      );

      expect(notify).toHaveBeenCalledOnce();
      expect(lastToast().message).toBe(
        'Couldn’t uninstall “Camera”. An App that uses it is running',
      );
      expect(lastToast().actions).toBeUndefined();
    });
  });

  it.each([
    ['a version', '0.4.0'],
    ['the whole Brick', undefined],
  ])(
    'rejects when uninstalling %s fails for another reason',
    async (_label, version) => {
      const FAILURE = new BrickRequestError('internal error', { status: 500 });
      injectVersionsService({
        ...createFakeVersionsService(),
        uninstallBrickVersion: () => Promise.reject(FAILURE),
        uninstallBrick: () => Promise.reject(FAILURE),
      });
      const { result } = renderVersions();
      await waitFor(() =>
        expect(result.current.versions?.rows).toHaveLength(4),
      );

      const versions = result.current.versions!;
      const run = (): Promise<void> =>
        version ? versions.uninstall(version) : versions.uninstallBrick!();
      // Rejecting keeps the confirm dialog open.
      await act(() => expect(run()).rejects.toBe(FAILURE));

      expect(notify).toHaveBeenCalledOnce();
      expect(lastToast().variant).toBe('error');
    },
  );

  it('names every failed version in the plural', async () => {
    failing = ['0.3.2', '0.3.1'];
    const { result } = renderVersions();
    await waitFor(() => expect(result.current.versions?.rows).toHaveLength(4));
    await act(() => result.current.versions!.install('0.3.1'));

    await act(() => result.current.versions!.uninstallBrick!());

    expect(lastToast()).toMatchObject({
      message:
        'Couldn’t uninstall versions 0.3.2, 0.3.1 of “Camera”. The other versions were uninstalled.',
      variant: 'warning',
      duration: 10000,
    });
  });

  type Versions = ReturnType<typeof useBrickVersions>['versions'];
  it.each([
    ['install', (v: Versions): Promise<void> => v!.install('0.3.1')],
    ['pin', (v: Versions): Promise<void> => v!.app!.pin('0.3.1')],
  ])(
    'keeps the version pending until %s has refetched it as installed',
    async (_name, run) => {
      // Real delays, so React renders between the install and the refetch.
      injectVersionsService(createFakeVersionsService({ delayMs: 20 }));
      const seen: { pending: boolean; installed: boolean }[] = [];
      const { result } = renderHook(
        () => {
          const hook = useBrickVersions({
            brickId: BRICK_ID,
            brickName: 'Camera',
            enabled: true,
            hasReleases: true,
            app: APP,
          });
          const row = hook.versions?.rows.find((r) => r.version === '0.3.1');
          if (row) {
            seen.push({
              pending: !!hook.versions?.pendingVersions.includes('0.3.1'),
              installed: row.isInstalled,
            });
          }
          return hook;
        },
        { wrapper },
      );
      await waitFor(() =>
        expect(result.current.versions?.rows).toHaveLength(4),
      );

      let done: Promise<void> | undefined;
      act(() => {
        done = run(result.current.versions);
      });
      await waitFor(() => expect(seen[seen.length - 1]?.installed).toBe(true));
      await act(() => done!);

      const firstPending = seen.findIndex((s) => s.pending);
      expect(firstPending).toBeGreaterThanOrEqual(0);
      expect(
        seen.slice(firstPending).filter((s) => !s.pending && !s.installed),
      ).toEqual([]);
      expect(seen[seen.length - 1]).toEqual({
        pending: false,
        installed: true,
      });
    },
  );

  it('pins the App to a version, then moves it back to Latest', async () => {
    const { result } = renderVersions(APP);
    await waitFor(() =>
      expect(result.current.versions?.app?.usedVersion).toBe('0.4.0'),
    );

    await act(() => result.current.versions!.app!.pin('0.3.1'));
    await waitFor(() =>
      expect(result.current.versions?.app?.choice).toEqual({
        mode: 'pinned',
        version: '0.3.1',
      }),
    );
    expect(result.current.versions?.app?.usedVersion).toBe('0.3.1');
    // The version was not on the board: the pin installs it first.
    expect(
      result.current.versions?.rows.find((row) => row.version === '0.3.1')
        ?.isInstalled,
    ).toBe(true);
    expect(lastToast().message).toBe(
      '“Camera” 0.3.1 pinned in Plant moisture alerts',
    );

    await act(() => result.current.versions!.app!.selectLatest());
    await waitFor(() =>
      expect(result.current.versions?.app?.choice).toEqual({ mode: 'latest' }),
    );
    expect(lastToast().message).toBe(
      'Plant moisture alerts now always uses the latest version',
    );
  });

  it('pins an installed version before the Brick details refetch ends', async () => {
    let detailsCalls = 0;
    let finishDetailsRefetch = (): void => undefined;
    const { result } = renderHook(
      () => {
        useQuery({
          queryKey: [BoardScopedQuery.GET_BRICK_DETAILS, BRICK_ID],
          queryFn: (): Promise<null> => {
            detailsCalls += 1;
            if (detailsCalls === 1) {
              return Promise.resolve(null);
            }
            return new Promise((resolve) => {
              finishDetailsRefetch = (): void => resolve(null);
            });
          },
        });
        return useBrickVersions({
          brickId: BRICK_ID,
          brickName: 'Camera',
          enabled: true,
          hasReleases: true,
          app: APP,
        });
      },
      { wrapper },
    );
    await waitFor(() =>
      expect(result.current.versions?.app?.usedVersion).toBe('0.4.0'),
    );

    await act(() => result.current.versions!.app!.pin('0.3.2'));

    expect(detailsCalls).toBe(2);
    expect(result.current.versions?.app?.choice).toEqual({
      mode: 'pinned',
      version: '0.3.2',
    });
    expect(lastToast().message).toBe(
      '“Camera” 0.3.2 pinned in Plant moisture alerts',
    );
    await act(async () => finishDetailsRefetch());
  });

  it('shows the version as installed when the pin installs it and then fails', async () => {
    injectVersionsService({
      ...createFakeVersionsService(),
      setAppBrickVersion: () => Promise.reject(new Error('pin failed')),
    });
    const { result } = renderVersions(APP);
    await waitFor(() =>
      expect(result.current.versions?.app?.usedVersion).toBe('0.4.0'),
    );

    await act(() =>
      result.current.versions!.app!.pin('0.3.1').catch(() => undefined),
    );

    expect(lastToast()).toMatchObject({
      message: 'Couldn’t pin “Camera” 0.3.1 in Plant moisture alerts.',
      variant: 'error',
    });
    await waitFor(() =>
      expect(
        result.current.versions?.rows.find((row) => row.version === '0.3.1')
          ?.isInstalled,
      ).toBe(true),
    );
    expect(result.current.versions?.app?.choice).toEqual({ mode: 'latest' });
  });
});

describe('useBrickVersions for a Brick with no releases', () => {
  it('gives no rows, no App state and no whole-Brick uninstall', () => {
    const { result } = renderHook(
      () =>
        useBrickVersions({
          brickId: BRICK_ID,
          brickName: 'Camera',
          enabled: true,
          hasReleases: false,
          app: APP,
        }),
      { wrapper },
    );

    expect(result.current.versions).toMatchObject({
      hasReleases: false,
      rows: [],
      isLoading: false,
    });
    expect(result.current.versions?.app).toBeUndefined();
    expect(result.current.isInstalled).toBeUndefined();
    expect(result.current.versions?.uninstallBrick).toBeUndefined();
  });
});

describe('useAppBrickVersions', () => {
  it('gives each Brick the App version and whether it is on the board', async () => {
    const { result: versions } = renderVersions(APP);
    await waitFor(() =>
      expect(versions.current.versions?.rows).toHaveLength(4),
    );
    await act(() => versions.current.versions!.app!.pin('0.3.2'));
    await act(() => versions.current.versions!.uninstall('0.3.2'));

    const { result } = renderHook(
      () =>
        useAppBrickVersions(
          APP.id,
          [
            { id: BRICK_ID, author: 'GreenLab' },
            { id: 'app:custom', author: 'App' },
            { id: 'arduino:camera_two', author: 'Arduino' },
            { id: 'arduino:mood', author: 'Arduino' },
          ],
          [
            { id: 'arduino:camera_two', status: 'not-installed' },
            { id: 'arduino:mood', status: 'installed' },
          ],
        ),
      { wrapper },
    );

    await waitFor(() =>
      expect(result.current).toEqual({
        [BRICK_ID]: { version: '0.3.2', isInstalled: false, isOrphan: false },
        'arduino:camera_two': { isInstalled: false },
        'arduino:mood': { isInstalled: true },
      }),
    );
  });

  it('gives a Brick on Latest its newest installed version', async () => {
    const { result: versions } = renderVersions(APP);
    await waitFor(() =>
      expect(versions.current.versions?.rows).toHaveLength(4),
    );
    await act(() => versions.current.versions!.uninstall('0.4.0'));

    const { result } = renderHook(
      () =>
        useAppBrickVersions(APP.id, [{ id: BRICK_ID, author: 'GreenLab' }], []),
      { wrapper },
    );

    await waitFor(() =>
      expect(result.current).toEqual({
        [BRICK_ID]: { version: '0.3.2', isInstalled: true, isOrphan: false },
      }),
    );
  });
});

describe('useAppBrickVersions, removed versions', () => {
  const appBricks = [{ id: BRICK_ID, author: 'GreenLab' }];

  beforeEach(() => {
    injectVersionsService({
      ...createFakeVersionsService(),
      getBrickReleases: async (): Promise<BrickRelease[]> => [
        { version: '0.4.0', installed: true, orphan: true },
        { version: '0.3.2', installed: true },
      ],
    });
  });

  it('marks the App version its author removed', async () => {
    const { result } = renderHook(
      () => useAppBrickVersions(APP.id, appBricks, [{ id: BRICK_ID }]),
      { wrapper },
    );

    await waitFor(() =>
      expect(result.current).toEqual({
        [BRICK_ID]: { version: '0.4.0', isInstalled: true, isOrphan: true },
      }),
    );
  });

  it('reads the removed flag from the installed version an App on Latest runs', async () => {
    injectVersionsService({
      ...createFakeVersionsService(),
      getBrickReleases: async (): Promise<BrickRelease[]> => [
        { version: '0.5.0', installed: false },
        { version: '0.4.0', installed: true, orphan: true },
      ],
    });
    const { result } = renderHook(
      () => useAppBrickVersions(APP.id, appBricks, [{ id: BRICK_ID }]),
      { wrapper },
    );

    await waitFor(() =>
      expect(result.current).toEqual({
        [BRICK_ID]: { version: '0.4.0', isInstalled: true, isOrphan: true },
      }),
    );
  });

  it('does not mark the version when the author removed the whole Brick', async () => {
    const { result } = renderHook(
      () =>
        useAppBrickVersions(APP.id, appBricks, [
          { id: BRICK_ID, orphan: true },
        ]),
      { wrapper },
    );

    await waitFor(() =>
      expect(result.current).toEqual({
        [BRICK_ID]: { version: '0.4.0', isInstalled: true, isOrphan: false },
      }),
    );
  });
});

describe('useAppBrickVersions with Brick sources', () => {
  it('skips a local Brick with no author and reads the index Brick versions', async () => {
    const { result } = renderHook(
      () =>
        useAppBrickVersions(
          APP.id,
          [
            { id: BRICK_ID, source: 'index' },
            { id: 'app:custom', source: 'local' },
            { id: 'arduino:mood', source: 'builtin' },
          ],
          [{ id: 'arduino:mood', status: 'installed' }],
        ),
      { wrapper },
    );

    await waitFor(() =>
      expect(result.current?.[BRICK_ID]?.version).toBeDefined(),
    );
    expect(result.current?.['arduino:mood']).toEqual({ isInstalled: true });
    expect(result.current).not.toHaveProperty('app:custom');
  });
});

describe('useInstallBrick', () => {
  it('installs the version with progress and refetches the Bricks list', async () => {
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
    const { result } = renderHook(() => useInstallBrick(), { wrapper });
    const onProgress = vi.fn();

    await act(() => result.current!(BRICK_ID, '0.3.0', { onProgress }));

    const releases = await getBrickReleases(BRICK_ID);
    expect(releases.find((r) => r.version === '0.3.0')?.installed).toBe(true);
    expect(onProgress).toHaveBeenCalled();
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: [BoardScopedQuery.LIST_BRICKS],
    });
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: [BoardScopedQuery.APP_BRICKS],
    });
  });

  it('is undefined without a versions API', () => {
    injectVersionsService({
      ...createFakeVersionsService(),
      isBrickVersionsAvailable: () => false,
    });
    const { result } = renderHook(() => useInstallBrick(), { wrapper });

    expect(result.current).toBeUndefined();
  });
});
