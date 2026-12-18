import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { IntlProvider } from 'react-intl';
import { describe, expect, it, vi } from 'vitest';

import BrickDetail from './BrickDetail';
import {
  BrickAppVersionState,
  BrickDetailLogic,
  BrickVersionsState,
} from './BrickDetail.type';
import {
  EditorAppBrickActions,
  EditorAppBrickState,
  EditorAppContext,
} from './editorAppContext';
import { makeVersions } from './sub-components/tabs/versions-tab/versionsTab.fixture';

// The Overview tab links each App in "Used in" with the router.
vi.mock('@tanstack/react-router', () => ({
  useNavigate: (): (() => void) => vi.fn(),
}));

const brickDetailLogic: BrickDetailLogic = () => ({
  brick: { id: 'arduino:camera', name: 'Camera', author: 'Arduino' },
  isBrickLoading: false,
  isCustomBrick: false,
  readme: '',
  models: [],
  readOnly: false,
  trainNewModelEnabled: false,
  addHuggingFaceModelEnabled: false,
  isReadOnlyApp: false,
  diskUsageWarning: () => undefined,
  onTrainNewModelClick: vi.fn(),
  openExternalLink: vi.fn(),
  downloadEIModel: vi.fn(),
  downloadGenericModel: vi.fn(),
  removeModel: vi.fn(),
  cancelModelDownload: vi.fn(),
  openModelPage: vi.fn(),
  getDownloadInfo: () => undefined,
  updateModelInUse: vi.fn(),
  isModelUninstalling: () => false,
  isModelInstalledInApp: () => false,
});

const renderDetail = (editorApp?: EditorAppBrickActions): void => {
  render(
    <IntlProvider locale="en">
      <EditorAppContext.Provider value={editorApp}>
        <BrickDetail
          brickId="arduino:camera"
          brickDetailLogic={brickDetailLogic}
        />
      </EditorAppContext.Provider>
    </IntlProvider>,
  );
};

const addButtonName = 'Add Camera to Snack Sorter';

describe('BrickDetail App actions', () => {
  it('adds the Brick to the App the editor provides', async () => {
    const addBrick = vi.fn();
    renderDetail({
      appName: 'Snack Sorter',
      isReadOnly: false,
      getBrickState: () => ({ isAdded: false, isPending: false }),
      addBrick,
      removeBrick: vi.fn(),
    });

    await userEvent.click(screen.getByRole('button', { name: addButtonName }));

    expect(addBrick).toHaveBeenCalledWith('arduino:camera');
  });

  it('shows no App actions without an editor App', () => {
    renderDetail();

    expect(
      screen.queryByRole('button', { name: addButtonName }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText('Added')).not.toBeInTheDocument();
  });

  it('shows no App actions for a Brick with no App state', () => {
    renderDetail({
      appName: 'Snack Sorter',
      isReadOnly: false,
      getBrickState: () => undefined,
      addBrick: vi.fn(),
      removeBrick: vi.fn(),
    });

    expect(
      screen.queryByRole('button', { name: addButtonName }),
    ).not.toBeInTheDocument();
  });
});

describe('BrickDetail used by Apps notice', () => {
  const renderWithStatus = (
    status: string | undefined,
    showInstallStatus = true,
  ): void => {
    const logic: BrickDetailLogic = (...args) => ({
      ...brickDetailLogic(...args),
      brick: {
        id: 'arduino:camera',
        name: 'Camera',
        author: 'Arduino',
        status,
        used_by_apps: [{ id: 'a1', name: 'Snack Sorter' }],
      },
    });
    render(
      <IntlProvider locale="en">
        <BrickDetail
          brickId="arduino:camera"
          brickDetailLogic={logic}
          showInstallStatus={showInstallStatus}
        />
      </IntlProvider>,
    );
  };
  const notice = 'Snack Sorter still uses this Brick. Install it to run it.';

  it('names the Apps when the Brick is not on the board', () => {
    renderWithStatus('not-installed');

    expect(screen.getByText(notice)).toBeInTheDocument();
  });

  it('shows no notice for a status it does not know', () => {
    renderWithStatus('installing');

    expect(screen.queryByText(notice)).not.toBeInTheDocument();
  });

  it('shows no notice for an installed Brick', () => {
    renderWithStatus('installed');

    expect(screen.queryByText(notice)).not.toBeInTheDocument();
  });

  it('shows no notice when the Brick has no status', () => {
    renderWithStatus(undefined);

    expect(screen.queryByText(notice)).not.toBeInTheDocument();
  });

  it('shows no notice in the editor', () => {
    renderWithStatus('not-installed', false);

    expect(screen.queryByText(notice)).not.toBeInTheDocument();
  });

  it('shows no notice in the editor for a Brick not in the App', () => {
    const logic: BrickDetailLogic = (...args) => ({
      ...brickDetailLogic(...args),
      brick: {
        id: 'arduino:camera',
        name: 'Camera',
        author: 'Arduino',
        status: 'not-installed',
        used_by_apps: [{ id: 'a1', name: 'Snack Sorter' }],
      },
    });
    render(
      <IntlProvider locale="en">
        <EditorAppContext.Provider
          value={{
            appName: 'Plant moisture alerts',
            isReadOnly: false,
            getBrickState: (): EditorAppBrickState => ({
              isAdded: false,
              isPending: false,
            }),
            addBrick: vi.fn(),
            removeBrick: vi.fn(),
          }}
        >
          <BrickDetail brickId="arduino:camera" brickDetailLogic={logic} />
        </EditorAppContext.Provider>
      </IntlProvider>,
    );

    expect(screen.queryByText(notice)).not.toBeInTheDocument();
  });
});

describe('BrickDetail Versions tab', () => {
  const renderVersions = ({
    versions,
    status = 'installed',
    showInstallStatus = true,
    editorApp,
    isReadmeError,
    orphan,
  }: {
    versions?: BrickVersionsState;
    status?: string;
    showInstallStatus?: boolean;
    editorApp?: EditorAppBrickActions;
    isReadmeError?: boolean;
    orphan?: boolean;
  }): void => {
    const logic: BrickDetailLogic = (...args) => ({
      ...brickDetailLogic(...args),
      brick: {
        id: 'arduino:camera',
        name: 'Camera',
        author: 'Arduino',
        status,
        orphan,
        code_examples: [{ name: 'Example' }],
      },
      versions,
      ...(isReadmeError && { readme: '', isReadmeError }),
    });
    render(
      <IntlProvider locale="en">
        <EditorAppContext.Provider value={editorApp}>
          <BrickDetail
            brickId="arduino:camera"
            brickDetailLogic={logic}
            showInstallStatus={showInstallStatus}
          />
        </EditorAppContext.Provider>
      </IntlProvider>,
    );
  };

  const editorApp: EditorAppBrickActions = {
    appName: 'Plant moisture alerts',
    isReadOnly: false,
    getBrickState: () => ({ isAdded: true, isPending: false }),
    addBrick: vi.fn(),
    removeBrick: vi.fn(),
  };

  const appVersion = (
    overrides: Partial<BrickAppVersionState> = {},
  ): BrickAppVersionState => ({
    appName: 'Plant moisture alerts',
    isReadOnly: false,
    choice: { mode: 'latest' },
    usedVersion: '0.4.0',
    pin: vi.fn(),
    selectLatest: vi.fn(),
    ...overrides,
  });

  it('shows no Versions tab without a versions API', () => {
    renderVersions({});

    expect(
      screen.queryByRole('tab', { name: 'Versions' }),
    ).not.toBeInTheDocument();
  });

  it('shows no Versions tab and no Brick menu for an Arduino Brick', () => {
    renderVersions({
      versions: makeVersions({ hasReleases: false, rows: [] }),
    });

    expect(
      screen.queryByRole('tab', { name: 'Versions' }),
    ).not.toBeInTheDocument();
    expect(screen.getByText('Installed')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Brick actions', hidden: true }),
    ).not.toBeInTheDocument();
  });

  it('shows no Install for a Brick with no releases', () => {
    renderVersions({
      versions: makeVersions({ hasReleases: false, rows: [] }),
      status: 'not-installed',
    });

    expect(
      screen.queryByRole('button', { name: 'Install' }),
    ).not.toBeInTheDocument();
  });

  it('opens the versions table on the Bricks page', async () => {
    renderVersions({ versions: makeVersions() });

    await userEvent.click(screen.getByRole('tab', { name: 'Versions' }));

    expect(
      screen.getByText(
        'Every version of this Brick, installed or not. Install gets the latest version.',
      ),
    ).toBeInTheDocument();
  });

  it('disables every tab but Overview and Versions when the Brick is not installed', async () => {
    renderVersions({ versions: makeVersions(), status: 'not-installed' });

    expect(screen.getByRole('tab', { name: 'Overview' })).not.toHaveAttribute(
      'aria-disabled',
    );
    expect(screen.getByRole('tab', { name: 'Usage examples' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    expect(screen.getByRole('tab', { name: 'Versions' })).not.toHaveAttribute(
      'aria-disabled',
    );

    await userEvent.click(screen.getByRole('tab', { name: 'Versions' }));

    expect(
      screen.getByText(
        'Every version of this Brick, installed or not. Install gets the latest version.',
      ),
    ).toBeInTheDocument();
  });

  const notAddedApp: EditorAppBrickActions = {
    ...editorApp,
    getBrickState: () => ({ isAdded: false, isPending: false }),
  };

  it('disables every tab but Overview and Versions in the editor for a Brick not in the App and not on the board', async () => {
    renderVersions({
      versions: makeVersions(),
      status: 'not-installed',
      showInstallStatus: false,
      editorApp: notAddedApp,
    });

    expect(screen.getByRole('tab', { name: 'Overview' })).not.toHaveAttribute(
      'aria-disabled',
    );
    expect(screen.getByRole('tab', { name: 'Usage examples' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    expect(screen.getByRole('tab', { name: 'Versions' })).not.toHaveAttribute(
      'aria-disabled',
    );

    await userEvent.hover(screen.getByText('Usage examples'));
    expect(
      await screen.findAllByText('Available once this Brick is installed'),
    ).not.toHaveLength(0);

    await userEvent.click(screen.getByRole('tab', { name: 'Versions' }));

    expect(
      screen.getByText(
        'Every version of this Brick, installed or not. Install gets the latest version.',
      ),
    ).toBeInTheDocument();
  });

  it('keeps every tab enabled in the editor once the Brick is on the board', () => {
    renderVersions({
      versions: makeVersions(),
      status: 'installed',
      showInstallStatus: false,
      editorApp: notAddedApp,
    });

    expect(
      screen.getByRole('tab', { name: 'Usage examples' }),
    ).not.toHaveAttribute('aria-disabled');
  });

  it('disables every tab but Overview and Versions in the editor for a Brick the App has and the board does not', async () => {
    renderVersions({
      versions: makeVersions({ app: appVersion() }),
      status: 'not-installed',
      showInstallStatus: false,
      editorApp,
    });

    expect(screen.getByRole('tab', { name: 'Usage examples' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    expect(screen.getByRole('tab', { name: 'Versions' })).not.toHaveAttribute(
      'aria-disabled',
    );

    await userEvent.hover(screen.getByText('Usage examples'));
    expect(
      await screen.findAllByText('Available once this Brick is installed'),
    ).not.toHaveLength(0);
  });

  it('disables every tab but Overview, with no tooltip, when the README download fails', async () => {
    renderVersions({
      versions: makeVersions({ app: appVersion() }),
      status: 'not-installed',
      showInstallStatus: false,
      editorApp,
      isReadmeError: true,
    });

    expect(screen.getByText('Something went wrong')).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Usage examples' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    expect(screen.getByRole('tab', { name: 'Versions' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );

    await userEvent.hover(screen.getByText('Usage examples'));
    // Longer than the tooltip's 300ms render delay.
    await new Promise((resolve) => setTimeout(resolve, 500));
    expect(
      screen.queryByText('Available once this Brick is installed'),
    ).not.toBeInTheDocument();
  });

  it('disables every tab but Overview in the editor for a Brick with no releases the App has and the board does not', () => {
    renderVersions({
      versions: makeVersions({ hasReleases: false, rows: [] }),
      status: 'not-installed',
      showInstallStatus: false,
      editorApp,
    });

    expect(screen.getByRole('tab', { name: 'Usage examples' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    expect(
      screen.queryByRole('tab', { name: 'Versions' }),
    ).not.toBeInTheDocument();
  });

  it('keeps every tab enabled in the editor for a Brick the App has on the board', () => {
    renderVersions({
      versions: makeVersions({ app: appVersion() }),
      status: 'installed',
      showInstallStatus: false,
      editorApp,
    });

    expect(
      screen.getByRole('tab', { name: 'Usage examples' }),
    ).not.toHaveAttribute('aria-disabled');
  });

  it('opens the versions table in the editor for a Brick on the board the App does not use', async () => {
    renderVersions({
      versions: makeVersions(),
      status: 'installed',
      showInstallStatus: false,
      editorApp: notAddedApp,
    });

    expect(screen.getByRole('tab', { name: 'Versions' })).not.toHaveAttribute(
      'aria-disabled',
    );

    await userEvent.click(screen.getByRole('tab', { name: 'Versions' }));

    expect(
      screen.getByText(
        'Every version of this Brick, installed or not. Install gets the latest version.',
      ),
    ).toBeInTheDocument();
  });

  it('opens the Versions tab from Review versions in the editor', async () => {
    renderVersions({
      versions: makeVersions({ app: appVersion() }),
      showInstallStatus: false,
      editorApp,
    });

    await userEvent.click(
      screen.getByRole('button', { name: 'Brick actions', hidden: true }),
    );
    await userEvent.click(
      screen.getByRole('menuitem', { name: 'Review versions' }),
    );

    expect(screen.getByRole('tab', { name: 'Versions' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
  });

  it('warns in the editor when the App’s version is not on the board', async () => {
    const versions = makeVersions({
      app: appVersion({
        choice: { mode: 'pinned', version: '0.3.1' },
        usedVersion: '0.3.1',
      }),
    });
    renderVersions({ versions, showInstallStatus: false, editorApp });

    const banner = screen
      .getByText(
        'Plant moisture alerts uses this version and won’t run. Install it again or use another version.',
      )
      .closest('[role="status"]') as HTMLElement;
    await userEvent.click(
      within(banner).getByRole('button', { name: /Install 0.3.1/ }),
    );
    expect(versions.install).toHaveBeenCalledWith('0.3.1');

    await userEvent.click(
      within(banner).getByRole('button', { name: 'Use other versions' }),
    );
    expect(screen.getByRole('tab', { name: 'Versions' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
  });

  it('disables the banner’s install button and the Versions tab’s while the board is offline', async () => {
    const versions = makeVersions({
      app: appVersion({
        choice: { mode: 'pinned', version: '0.3.1' },
        usedVersion: '0.3.1',
      }),
    });
    renderVersions({
      versions,
      showInstallStatus: false,
      editorApp: { ...editorApp, isBoardOffline: true },
    });

    const banner = screen
      .getByText(
        'Plant moisture alerts uses this version and won’t run. Install it again or use another version.',
      )
      .closest('[role="status"]') as HTMLElement;
    const bannerInstall = within(banner).getByRole('button', {
      name: /Install 0.3.1/,
    });
    expect(bannerInstall).toBeDisabled();
    await userEvent.click(bannerInstall);

    await userEvent.click(
      within(banner).getByRole('button', { name: 'Use other versions' }),
    );
    const panel = screen.getByRole('tabpanel');
    for (const button of within(panel).getAllByRole('button', {
      name: /^Install /,
    })) {
      expect(button).toBeDisabled();
    }
    expect(versions.install).not.toHaveBeenCalled();
  });

  it('warns in the editor when the author removed the App’s version', async () => {
    const versions = makeVersions({
      rows: makeVersions().rows.map((row) =>
        row.version === '0.3.2' ? { ...row, isOrphan: true } : row,
      ),
      app: appVersion({
        choice: { mode: 'pinned', version: '0.3.2' },
        usedVersion: '0.3.2',
      }),
    });
    renderVersions({ versions, showInstallStatus: false, editorApp });

    const banner = screen
      .getByText(
        'Plant moisture alerts still runs, because this version is installed. You can’t install it again on other boards.',
      )
      .closest('[role="status"]') as HTMLElement;
    expect(
      within(banner).getByText('The author removed version 0.3.2'),
    ).toBeInTheDocument();
    expect(
      within(banner).queryByRole('button', { name: /Install/ }),
    ).not.toBeInTheDocument();

    await userEvent.click(
      within(banner).getByRole('button', { name: 'Use other versions' }),
    );
    expect(screen.getByRole('tab', { name: 'Versions' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
  });

  it('shows only the deprecated notice in the editor when the author removed the whole Brick', async () => {
    const versions = makeVersions({
      rows: makeVersions().rows.map((row) => ({ ...row, isOrphan: true })),
      app: appVersion({
        choice: { mode: 'pinned', version: '0.3.2' },
        usedVersion: '0.3.2',
      }),
    });
    renderVersions({
      versions,
      showInstallStatus: false,
      editorApp,
      orphan: true,
    });

    expect(
      screen.getByText(/This Brick was removed from GitHub by its author/),
    ).toBeInTheDocument();
    expect(
      screen.queryByText('The author removed version 0.3.2'),
    ).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('tab', { name: 'Versions' }));
    expect(screen.getByText('0.3.2')).toBeInTheDocument();
    expect(
      screen.queryByRole('img', { name: /The author removed version/ }),
    ).not.toBeInTheDocument();
  });

  it('shows only the deprecated notice on the Bricks page when the author removed the whole Brick', async () => {
    renderVersions({
      versions: makeVersions({
        rows: makeVersions().rows.map((row) => ({ ...row, isOrphan: true })),
      }),
      orphan: true,
    });

    expect(
      screen.getByText(/This Brick was removed from GitHub by its author/),
    ).toBeInTheDocument();

    await userEvent.click(screen.getByRole('tab', { name: 'Versions' }));
    expect(screen.getByText('0.3.2')).toBeInTheDocument();
    expect(
      screen.queryByRole('img', { name: /The author removed version/ }),
    ).not.toBeInTheDocument();
  });

  it('shows the latest version in the header when the App is pinned to an older one', () => {
    renderVersions({
      versions: makeVersions({
        app: appVersion({
          choice: { mode: 'pinned', version: '0.3.2' },
          usedVersion: '0.3.2',
        }),
      }),
      showInstallStatus: false,
      editorApp,
    });

    expect(screen.getByText('0.4.0')).toBeInTheDocument();
    expect(screen.queryByText('0.3.2')).not.toBeInTheDocument();
  });
});

describe('BrickDetail README not available', () => {
  const renderEditor = ({
    editorApp,
    orphan,
    status = 'installed',
    readme = 'Logs soil moisture.',
    isReadmeOffline,
    isReadmeError,
    isReadmeLoading,
  }: {
    editorApp?: EditorAppBrickActions;
    orphan?: boolean;
    status?: string;
    readme?: string | null;
    isReadmeOffline?: boolean;
    isReadmeError?: boolean;
    isReadmeLoading?: boolean;
  }): void => {
    const logic: BrickDetailLogic = (...args) => ({
      ...brickDetailLogic(...args),
      brick: {
        id: 'greenlab:plant_moisture_alerts',
        name: 'Plant moisture alerts',
        author: 'GreenLab',
        status,
        code_examples: [{ name: 'Example' }],
        repo_url: 'https://example.com/greenlab',
        orphan,
      },
      readme,
      isReadmeOffline,
      isReadmeError,
      isReadmeLoading,
    });
    render(
      <IntlProvider locale="en">
        <EditorAppContext.Provider value={editorApp}>
          <BrickDetail
            brickId="greenlab:plant_moisture_alerts"
            brickDetailLogic={logic}
          />
        </EditorAppContext.Provider>
      </IntlProvider>,
    );
  };

  const editorApp = (
    overrides: Partial<EditorAppBrickActions> = {},
  ): EditorAppBrickActions => ({
    appName: 'Snack Sorter',
    isReadOnly: false,
    getBrickState: () => ({ isAdded: false, isPending: false }),
    addBrick: vi.fn(),
    removeBrick: vi.fn(),
    ...overrides,
  });

  it('shows the offline state, disables the other tabs and Add, and retries', async () => {
    const retryBrickDetail = vi.fn();
    renderEditor({
      editorApp: editorApp({ isBoardOffline: true, retryBrickDetail }),
      status: 'not-installed',
    });

    expect(screen.getByText('Your board is offline')).toBeInTheDocument();
    expect(screen.queryByText('Logs soil moisture.')).not.toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Usage examples' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    expect(
      screen.getByRole('button', {
        name: 'Add Plant moisture alerts to Snack Sorter',
      }),
    ).toBeDisabled();

    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(retryBrickDetail).toHaveBeenCalledTimes(1);
  });

  it('keeps the README and Add of a Brick on the board while offline', () => {
    renderEditor({ editorApp: editorApp({ isBoardOffline: true }) });

    expect(screen.queryByText('Your board is offline')).not.toBeInTheDocument();
    expect(screen.getByText('Logs soil moisture.')).toBeInTheDocument();
    expect(
      screen.getByRole('button', {
        name: 'Add Plant moisture alerts to Snack Sorter',
      }),
    ).toBeEnabled();
    expect(
      screen.getByRole('tab', { name: 'Usage examples' }),
    ).not.toHaveAttribute('aria-disabled');
  });

  it('shows a loader, and no "File not found", while the README downloads', () => {
    renderEditor({
      editorApp: editorApp(),
      status: 'not-installed',
      readme: null,
      isReadmeLoading: true,
    });

    expect(screen.getByRole('tabpanel')).toBeInTheDocument();
    expect(screen.queryByText('File not found')).not.toBeInTheDocument();
  });

  it('shows the computer offline state when the README cannot be downloaded, and retries', async () => {
    const retryBrickDetail = vi.fn();
    renderEditor({
      editorApp: editorApp({ retryBrickDetail }),
      status: 'not-installed',
      readme: '',
      isReadmeOffline: true,
    });

    expect(screen.getByText('Your computer is offline')).toBeInTheDocument();
    expect(screen.queryByText('Your board is offline')).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', {
        name: 'Add Plant moisture alerts to Snack Sorter',
      }),
    ).toBeEnabled();

    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(retryBrickDetail).toHaveBeenCalledTimes(1);
  });

  it('shows the error state and keeps Add enabled when the README download fails, and retries', async () => {
    const retryBrickDetail = vi.fn();
    renderEditor({
      editorApp: editorApp({ retryBrickDetail }),
      status: 'not-installed',
      readme: '',
      isReadmeError: true,
    });

    expect(screen.getByText('Something went wrong')).toBeInTheDocument();
    expect(
      screen.getByText('We couldn’t load this Brick. Try again in a moment.'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', {
        name: 'Add Plant moisture alerts to Snack Sorter',
      }),
    ).toBeEnabled();

    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(retryBrickDetail).toHaveBeenCalledTimes(1);
  });

  it('shows the README, not the error state, when the README download fails and the Brick has a README', () => {
    renderEditor({
      editorApp: editorApp(),
      status: 'not-installed',
      readme: 'Logs soil moisture.',
      isReadmeError: true,
    });

    expect(screen.getByText('Logs soil moisture.')).toBeInTheDocument();
    expect(screen.queryByText('Something went wrong')).not.toBeInTheDocument();
  });

  it('shows the board offline state, not the error state, when the board is offline', () => {
    renderEditor({
      editorApp: editorApp({ isBoardOffline: true }),
      status: 'not-installed',
      readme: '',
      isReadmeError: true,
    });

    expect(screen.getByText('Your board is offline')).toBeInTheDocument();
    expect(screen.queryByText('Something went wrong')).not.toBeInTheDocument();
  });

  it('shows the board offline state when the board and the computer are offline', () => {
    renderEditor({
      editorApp: editorApp({ isBoardOffline: true }),
      status: 'not-installed',
      readme: '',
      isReadmeOffline: true,
    });

    expect(screen.getByText('Your board is offline')).toBeInTheDocument();
    expect(
      screen.queryByText('Your computer is offline'),
    ).not.toBeInTheDocument();
  });

  it('shows the README of an App’s custom Brick while offline', () => {
    renderEditor({
      editorApp: editorApp({
        isBoardOffline: true,
        getBrickState: () => undefined,
      }),
      status: 'not-installed',
    });

    expect(screen.queryByText('Your board is offline')).not.toBeInTheDocument();
    expect(screen.getByText('Logs soil moisture.')).toBeInTheDocument();
  });

  it('shows a Brick removed from GitHub as deprecated, with its README and no Repository link', () => {
    renderEditor({
      editorApp: editorApp({
        getBrickState: () => ({ isAdded: true, isPending: false }),
      }),
      orphan: true,
    });

    expect(screen.getByText('Deprecated')).toBeInTheDocument();
    expect(
      screen.getByText(
        'This Brick was removed from GitHub by its author and is deprecated. It keeps working in your Apps, but you can’t install other versions.',
      ),
    ).toBeInTheDocument();
    expect(screen.getByText('Logs soil moisture.')).toBeInTheDocument();
    expect(screen.queryByText('README not available')).not.toBeInTheDocument();
    expect(screen.queryByText('Repository')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Try again' }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('tab', { name: 'Usage examples' }),
    ).not.toHaveAttribute('aria-disabled');
  });

  it('shows README not available for a deprecated Brick with no README', () => {
    renderEditor({
      editorApp: editorApp({
        getBrickState: () => ({ isAdded: true, isPending: false }),
      }),
      orphan: true,
      readme: '',
    });

    expect(screen.getByText('README not available')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Try again' }),
    ).not.toBeInTheDocument();
  });
});

describe('BrickDetail README not available on the Bricks page', () => {
  const renderBricksPage = ({
    orphan,
    status = 'installed',
    isBoardOffline = false,
    onTryAgain,
  }: {
    orphan?: boolean;
    status?: string;
    isBoardOffline?: boolean;
    onTryAgain?: () => void;
  }): void => {
    const logic: BrickDetailLogic = (...args) => ({
      ...brickDetailLogic(...args),
      brick: {
        id: 'greenlab:plant_moisture_alerts',
        name: 'Plant moisture alerts',
        author: 'GreenLab',
        status,
        code_examples: [{ name: 'Example' }],
        repo_url: 'https://example.com/greenlab',
        orphan,
      },
      readme: 'Logs soil moisture.',
      versions: makeVersions(),
    });
    render(
      <IntlProvider locale="en">
        <BrickDetail
          brickId="greenlab:plant_moisture_alerts"
          brickDetailLogic={logic}
          showInstallStatus
          isBoardOffline={isBoardOffline}
          onTryAgain={onTryAgain}
        />
      </IntlProvider>,
    );
  };

  it('shows the offline state, disables the other tabs and Install, and retries', async () => {
    const onTryAgain = vi.fn();
    renderBricksPage({
      isBoardOffline: true,
      onTryAgain,
      status: 'not-installed',
    });

    expect(screen.getByText('Your board is offline')).toBeInTheDocument();
    expect(screen.queryByText('Logs soil moisture.')).not.toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Usage examples' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    expect(screen.getByRole('tab', { name: 'Versions' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    expect(screen.getByRole('button', { name: 'Install' })).toBeDisabled();

    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onTryAgain).toHaveBeenCalledTimes(1);
  });

  it('keeps the README of a Brick on the board while offline', () => {
    renderBricksPage({ isBoardOffline: true });

    expect(screen.queryByText('Your board is offline')).not.toBeInTheDocument();
    expect(screen.getByText('Logs soil moisture.')).toBeInTheDocument();
  });

  it('shows a Brick removed from GitHub as deprecated, with no Install for versions not on the board', async () => {
    renderBricksPage({ orphan: true });

    expect(screen.getByText('Deprecated')).toBeInTheDocument();
    expect(
      screen.getByText(/This Brick was removed from GitHub by its author/),
    ).toBeInTheDocument();
    expect(screen.getByText('Logs soil moisture.')).toBeInTheDocument();
    expect(screen.queryByText('Repository')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('tab', { name: 'Versions' }));
    expect(screen.getByText('0.3.1')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Install 0.3.1' }),
    ).not.toBeInTheDocument();
  });
});
