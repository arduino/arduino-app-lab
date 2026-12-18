import { getBrickDetails } from '@cloud-editor-mono/domain/src/services/services-by-app/app-lab';
import {
  AppBrickListItem,
  BrickListItem,
} from '@cloud-editor-mono/infrastructure';
import { InstallBrick } from '@cloud-editor-mono/ui-components/lib/components-by-app/app-lab';
import { act, renderHook, waitFor } from '@testing-library/react';
import { createElement, ReactNode } from 'react';
import { IntlProvider } from 'react-intl';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useAppBrickActions } from './useAppBrickActions';

vi.mock(
  '@cloud-editor-mono/domain/src/services/services-by-app/app-lab',
  () => ({
    getBrickDetails: vi.fn(),
    openLinkExternal: vi.fn(),
  }),
);

const community: BrickListItem = {
  id: 'greenlab:plant',
  name: 'Plant moisture alerts',
  author: 'GreenLab',
  version: '0.4.0',
  status: 'not-installed',
};

const wrapper = ({ children }: { children: ReactNode }): ReactNode =>
  createElement(IntlProvider, { locale: 'en' }, children);

const renderActions = (
  overrides: Partial<Parameters<typeof useAppBrickActions>[0]> = {},
): {
  result: { current: ReturnType<typeof useAppBrickActions> };
  addAppBrick: ReturnType<typeof vi.fn>;
  sendAppLabNotification: ReturnType<typeof vi.fn>;
} => {
  const addAppBrick = vi.fn().mockResolvedValue(true);
  const sendAppLabNotification = vi.fn();
  const { result } = renderHook(
    () =>
      useAppBrickActions({
        appId: 'app-1',
        appName: 'Snack Sorter',
        appBricks: [],
        bricks: [community],
        installBrick: vi.fn().mockResolvedValue(undefined),
        addAppBrick,
        deleteAppBrick: vi.fn(),
        addAppCustomBrick: vi.fn(),
        renameAppCustomBrick: vi.fn(),
        sendAppLabNotification,
        ...overrides,
      }),
    { wrapper },
  );
  return { result, addAppBrick, sendAppLabNotification };
};

describe('useAppBrickActions install before Add', () => {
  beforeEach(() => {
    vi.mocked(getBrickDetails).mockResolvedValue({
      id: community.id,
      license: 'Apache 2.0',
    });
  });

  it('opens the install dialog for a Community Brick not on the board', async () => {
    const { result, addAppBrick } = renderActions();

    await act(() => result.current.addBrick(community.id ?? ''));

    const dialog = result.current.installBrickDialogLogic();
    expect(dialog.open).toBe(true);
    expect(dialog.brick).toEqual({
      id: community.id,
      name: 'Plant moisture alerts',
      version: '0.4.0',
      author: 'GreenLab',
      license: 'Apache 2.0',
    });
    expect(addAppBrick).not.toHaveBeenCalled();
  });

  it('adds an installed Community Brick at once', async () => {
    const installBrick = vi.fn<InstallBrick>();
    const { result, addAppBrick } = renderActions({
      bricks: [{ ...community, status: 'installed' }],
      installBrick,
    });

    await act(() => result.current.addBrick(community.id ?? ''));

    expect(result.current.installBrickDialogLogic().open).toBe(false);
    expect(installBrick).not.toHaveBeenCalled();
    expect(addAppBrick).toHaveBeenCalledWith(
      community.id,
      undefined,
      false,
      undefined,
    );
  });

  it('adds an Arduino Brick at once, with no install', async () => {
    const installBrick = vi.fn<InstallBrick>();
    const { result, addAppBrick } = renderActions({
      bricks: [{ ...community, author: 'Arduino' }],
      installBrick,
    });

    await act(() => result.current.addBrick(community.id ?? ''));

    expect(result.current.installBrickDialogLogic().open).toBe(false);
    expect(installBrick).not.toHaveBeenCalled();
    expect(addAppBrick).toHaveBeenCalledWith(
      community.id,
      undefined,
      false,
      undefined,
    );
  });

  it('adds at once without an install API', async () => {
    const { result, addAppBrick } = renderActions({ installBrick: undefined });

    await act(() => result.current.addBrick(community.id ?? ''));

    expect(result.current.installBrickDialogLogic().open).toBe(false);
    expect(addAppBrick).toHaveBeenCalledOnce();
  });

  it('installs the version, then adds the Brick with it', async () => {
    let finishInstall: () => void = () => undefined;
    const installBrick = vi.fn<InstallBrick>(
      (_id, _version, options) =>
        new Promise((resolve) => {
          options?.onProgress?.({ receivedBytes: 50, totalBytes: 100 });
          finishInstall = resolve;
        }),
    );
    const { result, addAppBrick } = renderActions({ installBrick });
    await act(() => result.current.addBrick(community.id ?? ''));

    act(() => {
      const dialog = result.current.installBrickDialogLogic();
      dialog.confirmAction(dialog.brick!);
    });

    expect(installBrick).toHaveBeenCalledWith(
      community.id,
      '0.4.0',
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
    expect(result.current.downloads).toEqual([
      expect.objectContaining({
        progress: { receivedBytes: 50, totalBytes: 100 },
      }),
    ]);
    expect(addAppBrick).not.toHaveBeenCalled();

    await act(async () => finishInstall());

    await waitFor(() =>
      expect(addAppBrick).toHaveBeenCalledWith(
        community.id,
        undefined,
        false,
        '0.4.0',
      ),
    );
    await waitFor(() => expect(result.current.downloads).toEqual([]));
  });

  it('closes the download toast when the Brick is added, before its configuration loads', async () => {
    const installBrick = vi.fn<InstallBrick>().mockResolvedValue(undefined);
    const { result, addAppBrick } = renderActions({ installBrick });
    await act(() => result.current.addBrick(community.id ?? ''));
    // The configuration check after the add never ends.
    vi.mocked(getBrickDetails).mockReturnValue(new Promise(() => undefined));

    act(() => {
      const dialog = result.current.installBrickDialogLogic();
      dialog.confirmAction(dialog.brick!);
    });

    await waitFor(() => expect(addAppBrick).toHaveBeenCalled());
    await waitFor(() => expect(result.current.downloads).toEqual([]));
  });

  it('adds nothing when the install fails, and Retry installs again without the dialog', async () => {
    const installBrick = vi
      .fn<InstallBrick>()
      .mockRejectedValueOnce(new Error('No space left'))
      .mockResolvedValueOnce(undefined);
    const { result, addAppBrick, sendAppLabNotification } = renderActions({
      installBrick,
    });
    await act(() => result.current.addBrick(community.id ?? ''));

    await act(async () => {
      const dialog = result.current.installBrickDialogLogic();
      dialog.onOpenChange(false);
      dialog.confirmAction(dialog.brick!);
    });

    await waitFor(() => expect(sendAppLabNotification).toHaveBeenCalled());
    const snackbar = sendAppLabNotification.mock.calls[0][0];
    expect(snackbar).toMatchObject({
      message: 'Couldn’t install “Plant moisture alerts” 0.4.0',
      variant: 'error',
      duration: 10000,
    });
    expect(snackbar.actions.map((a: { text: string }) => a.text)).toEqual([
      'Retry',
    ]);
    expect(addAppBrick).not.toHaveBeenCalled();
    expect(result.current.downloads).toEqual([]);

    const dismiss = vi.fn();
    await act(async () => snackbar.actions[0].onClick({ dismiss }));

    expect(dismiss).toHaveBeenCalledOnce();
    expect(installBrick).toHaveBeenCalledTimes(2);
    expect(result.current.installBrickDialogLogic().open).toBe(false);
    await waitFor(() =>
      expect(addAppBrick).toHaveBeenCalledWith(
        community.id,
        undefined,
        false,
        '0.4.0',
      ),
    );
  });

  it('adds nothing and shows no snackbar when the download is stopped', async () => {
    const installBrick = vi.fn<InstallBrick>(
      (_id, _version, options) =>
        new Promise((_resolve, reject) => {
          options?.signal?.addEventListener('abort', () =>
            reject(new Error('stopped')),
          );
        }),
    );
    const { result, addAppBrick, sendAppLabNotification } = renderActions({
      installBrick,
    });
    await act(() => result.current.addBrick(community.id ?? ''));
    act(() => {
      const dialog = result.current.installBrickDialogLogic();
      dialog.confirmAction(dialog.brick!);
    });

    await act(async () => result.current.stopDownload(community.id ?? ''));

    await waitFor(() => expect(result.current.downloads).toEqual([]));
    expect(sendAppLabNotification).not.toHaveBeenCalled();
    expect(addAppBrick).not.toHaveBeenCalled();
  });
});

describe('useAppBrickActions add', () => {
  it('adds the Brick, then opens its configuration when a variable is required', async () => {
    vi.mocked(getBrickDetails).mockResolvedValue({
      id: 'camera',
      config_variables: [{ name: 'token', required: true }],
    });
    const { result, addAppBrick } = renderActions();

    await act(() => result.current.addBrick('camera'));

    expect(addAppBrick).toHaveBeenCalledExactlyOnceWith(
      'camera',
      undefined,
      false,
      undefined,
    );
    expect(result.current.configuringBrickId).toBe('camera');
    expect(result.current.pendingBrickIds).toEqual([]);
  });

  it('opens no configuration and keeps nothing pending when Add fails', async () => {
    const { result } = renderActions({
      addAppBrick: vi.fn().mockResolvedValue(false),
    });

    await act(() => result.current.addBrick('camera'));

    expect(result.current.configuringBrickId).toBeUndefined();
    expect(result.current.pendingBrickIds).toEqual([]);
  });
});

describe('useAppBrickActions rename and remove', () => {
  const customBrick: AppBrickListItem = {
    id: 'im_connector',
    name: 'IM Connector',
    author: 'App',
  };

  it('opens Rename with the Brick and renames it on confirm', async () => {
    const renameAppCustomBrick = vi.fn().mockResolvedValue(true);
    const { result } = renderActions({ renameAppCustomBrick });

    act(() => result.current.openRenameAppBrickDialog(customBrick));
    const dialog = result.current.renameAppBrickDialogLogic();

    expect(dialog.open).toBe(true);
    expect(dialog.isRename).toBe(true);
    expect(dialog.brick).toBe(customBrick);
    await expect(
      dialog.confirmAction('Valerio Super bRICK', 'im_connector'),
    ).resolves.toBe(true);
    expect(renameAppCustomBrick).toHaveBeenCalledExactlyOnceWith(
      'im_connector',
      { name: 'Valerio Super bRICK' },
    );
  });

  it('opens Remove with the Brick and the App, and removes it on confirm', async () => {
    const deleteAppBrick = vi.fn().mockResolvedValue(false);
    const { result } = renderActions({
      appBricks: [customBrick],
      deleteAppBrick,
    });

    act(() => result.current.openDeleteAppBrickDialog(customBrick));
    const dialog = result.current.deleteAppBrickDialogLogic();

    expect(dialog).toMatchObject({
      open: true,
      brick: customBrick,
      appName: 'Snack Sorter',
      isOnBoard: true,
    });
    await expect(dialog.confirmAction('im_connector')).resolves.toBe(false);
    expect(deleteAppBrick).toHaveBeenCalledExactlyOnceWith('im_connector');
  });

  it('says a Brick that is not installed is not on the board', () => {
    const { result } = renderActions({
      appBricks: [customBrick],
      bricks: [{ id: customBrick.id, status: 'not-installed' }],
    });

    act(() => result.current.openDeleteAppBrickDialog(customBrick));

    expect(result.current.deleteAppBrickDialogLogic().isOnBoard).toBe(false);
  });
});
