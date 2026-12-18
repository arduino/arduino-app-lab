import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { IntlProvider } from 'react-intl';
import { describe, expect, it, vi } from 'vitest';

import {
  BrickAppVersionState,
  BrickVersionsState,
} from '../../../BrickDetail.type';
import { VersionPicker } from './VersionPicker';
import styles from './versions-tab.module.scss';
import { makeVersions } from './versionsTab.fixture';

const makeApp = (
  overrides: Partial<BrickAppVersionState> = {},
): BrickAppVersionState => ({
  appName: 'Plant moisture alerts',
  isReadOnly: false,
  choice: { mode: 'latest' },
  usedVersion: '0.4.0',
  pin: vi.fn(() => Promise.resolve()),
  selectLatest: vi.fn(() => Promise.resolve()),
  ...overrides,
});

const renderPicker = (
  app: BrickAppVersionState,
  versions: BrickVersionsState = makeVersions(),
): void => {
  render(
    <IntlProvider locale="en">
      <VersionPicker brickName="Camera" versions={versions} app={app} />
    </IntlProvider>,
  );
};

const latestRow = (): HTMLElement =>
  screen.getByRole('row', { name: /^Latest \(0\.4\.0\)/ });

const versionRow = (version: string): HTMLElement =>
  screen.getByRole('row', {
    name: new RegExp(`^${version.replace(/\./g, '\\.')}( |$)`),
  });

describe('VersionPicker', () => {
  it('selects Latest and marks it In use', () => {
    renderPicker(makeApp());

    expect(latestRow()).toHaveAttribute('aria-selected', 'true');
    expect(screen.getAllByText('In use')).toHaveLength(1);
    expect(screen.queryByText('Pinned')).not.toBeInTheDocument();
  });

  it('pins an installed version after the confirmation', async () => {
    const app = makeApp();
    renderPicker(app);

    await userEvent.click(versionRow('0.3.2'));
    const dialog = await screen.findByRole('dialog');

    expect(
      within(dialog).getByText('Pin “Camera” 0.3.2 in Plant moisture alerts?'),
    ).toBeInTheDocument();
    expect(app.pin).not.toHaveBeenCalled();
    await userEvent.click(
      within(dialog).getByRole('button', { name: /^Pin 0.3.2/ }),
    );

    await waitFor(() => expect(app.pin).toHaveBeenCalledWith('0.3.2'));
  });

  it('installs and pins a version that is not on the board', async () => {
    const app = makeApp();
    renderPicker(app);

    await userEvent.click(versionRow('0.3.1'));
    const dialog = await screen.findByRole('dialog');

    expect(
      within(dialog).getByText(/^0\.3\.1 will be installed\. From now on/),
    ).toBeInTheDocument();
    await userEvent.click(
      within(dialog).getByRole('button', { name: /^Install and pin/ }),
    );

    await waitFor(() => expect(app.pin).toHaveBeenCalledWith('0.3.1'));
  });

  it('closes the dialog while the version installs and shows Installing… on its row', async () => {
    const app = makeApp({
      pin: vi.fn(() => new Promise<void>(() => undefined)),
    });
    const { rerender } = render(
      <IntlProvider locale="en">
        <VersionPicker brickName="Camera" versions={makeVersions()} app={app} />
      </IntlProvider>,
    );

    await userEvent.click(versionRow('0.3.1'));
    const dialog = await screen.findByRole('dialog');
    await userEvent.click(
      within(dialog).getByRole('button', { name: /^Install and pin/ }),
    );

    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    expect(latestRow()).toHaveAttribute('aria-selected', 'true');

    rerender(
      <IntlProvider locale="en">
        <VersionPicker
          brickName="Camera"
          versions={makeVersions({ pendingVersions: ['0.3.1'] })}
          app={app}
        />
      </IntlProvider>,
    );
    expect(
      within(versionRow('0.3.1')).getByRole('button', {
        name: 'Install 0.3.1',
      }),
    ).toHaveTextContent('Installing…');
  });

  it('moves a pinned App back to Latest after the confirmation', async () => {
    const app = makeApp({
      choice: { mode: 'pinned', version: '0.3.2' },
      usedVersion: '0.3.2',
    });
    renderPicker(app);

    expect(versionRow('0.3.2')).toHaveAttribute('aria-selected', 'true');
    expect(
      within(within(versionRow('0.3.2')).getByRole('rowheader')).getByText(
        'Pinned',
      ),
    ).toBeInTheDocument();
    await userEvent.click(latestRow());
    const dialog = await screen.findByRole('dialog');
    await userEvent.click(
      within(dialog).getByRole('button', { name: /^Use latest version/ }),
    );

    await waitFor(() => expect(app.selectLatest).toHaveBeenCalledTimes(1));
  });

  it('warns when the pinned version is not on the board', async () => {
    const versions = makeVersions();
    renderPicker(
      makeApp({
        choice: { mode: 'pinned', version: '0.3.1' },
        usedVersion: '0.3.1',
      }),
      versions,
    );

    const warning = screen.getByRole('img', {
      name: 'Version 0.3.1 isn’t installed on Kitchen board',
    });
    await userEvent.hover(warning);
    expect(
      await screen.findByText(
        'Version 0.3.1 isn’t installed on Kitchen board',
        {
          selector: ':not([aria-label])',
        },
      ),
    ).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole('button', { name: 'Install 0.3.1' }),
    );

    expect(versions.install).toHaveBeenCalledWith('0.3.1');
  });

  it('warns on a version its author removed', async () => {
    const versions = makeVersions({
      rows: makeVersions().rows.map((row) =>
        row.version === '0.3.2' ? { ...row, isOrphan: true } : row,
      ),
    });
    renderPicker(
      makeApp({
        choice: { mode: 'pinned', version: '0.3.2' },
        usedVersion: '0.3.2',
      }),
      versions,
    );

    const warning = within(versionRow('0.3.2')).getByRole('img', {
      name: 'The author removed version 0.3.2',
    });
    expect(within(versionRow('0.3.2')).getByText('In use')).toBeInTheDocument();
    await userEvent.hover(warning);
    expect(
      await screen.findByText('The author removed version 0.3.2', {
        selector: ':not([aria-label])',
      }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('img', { name: /The author removed version 0\.4\.0/ }),
    ).not.toBeInTheDocument();
  });

  it('warns on a removed version that the App does not use', () => {
    const versions = makeVersions({
      rows: makeVersions().rows.map((row) =>
        row.version === '0.3.2' ? { ...row, isOrphan: true } : row,
      ),
    });
    renderPicker(makeApp(), versions);

    expect(
      within(versionRow('0.3.2')).getByRole('img', {
        name: 'The author removed version 0.3.2',
      }),
    ).toBeInTheDocument();
  });

  it('installs a version without selecting its row', async () => {
    const versions = makeVersions();
    const app = makeApp();
    renderPicker(app, versions);

    await userEvent.click(
      screen.getByRole('button', { name: 'Install 0.3.1' }),
    );
    screen.getByRole('button', { name: 'Install 0.3.1' }).focus();
    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard(' ');

    expect(versions.install).toHaveBeenCalledTimes(3);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(latestRow()).toHaveAttribute('aria-selected', 'true');
  });

  it('does not install a pending version again from the keyboard', () => {
    const versions = makeVersions({ pendingVersions: ['0.3.1'] });
    renderPicker(makeApp(), versions);

    const pending = screen.getByRole('button', { name: 'Install 0.3.1' });
    for (const key of ['Enter', ' ']) {
      fireEvent.keyDown(pending, { key });
      fireEvent.keyUp(pending, { key });
    }

    expect(versions.install).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(latestRow()).toHaveAttribute('aria-selected', 'true');
  });

  it('disables the install buttons and the versions not on the board while the board is offline', async () => {
    const versions = makeVersions();
    render(
      <IntlProvider locale="en">
        <VersionPicker
          brickName="Camera"
          versions={versions}
          app={makeApp()}
          isInstallDisabled
        />
      </IntlProvider>,
    );

    const button = screen.getByRole('button', { name: 'Install 0.3.1' });
    expect(button).toBeDisabled();
    await userEvent.click(button);
    for (const key of ['Enter', ' ']) {
      fireEvent.keyDown(button, { key });
      fireEvent.keyUp(button, { key });
    }
    expect(versionRow('0.3.1')).toHaveAttribute('data-disabled');
    expect(versionRow('0.3.2')).not.toHaveAttribute('data-disabled');
    await userEvent.click(versionRow('0.3.1'));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(versions.install).not.toHaveBeenCalled();
  });

  it('disables every choice in a read-only App', async () => {
    renderPicker(makeApp({ isReadOnly: true }));

    await userEvent.click(versionRow('0.3.2'));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(latestRow()).toHaveAttribute('aria-selected', 'true');
    expect(versionRow('0.3.2')).toHaveAttribute('aria-selected', 'false');
    expect(versionRow('0.3.2')).toHaveAttribute('data-disabled');
  });

  it('offers only the versions on the board when the Brick cannot be installed', async () => {
    render(
      <IntlProvider locale="en">
        <VersionPicker
          brickName="Camera"
          versions={makeVersions()}
          app={makeApp()}
          canInstall={false}
        />
      </IntlProvider>,
    );

    expect(
      screen.queryByRole('button', { name: 'Install 0.3.1' }),
    ).not.toBeInTheDocument();
    expect(versionRow('0.3.1')).toHaveAttribute('data-disabled');
    expect(versionRow('0.3.2')).not.toHaveAttribute('data-disabled');

    await userEvent.click(versionRow('0.3.1'));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('still installs a version in a read-only App', async () => {
    const versions = makeVersions();
    renderPicker(makeApp({ isReadOnly: true }), versions);

    await userEvent.click(
      screen.getByRole('button', { name: 'Install 0.3.1' }),
    );

    expect(versions.install).toHaveBeenCalledWith('0.3.1');
  });

  it('shows the latest version’s size on the Latest row', () => {
    renderPicker(makeApp());

    const row = latestRow();
    expect(within(row).getByText('(0.4.0)')).toBeInTheDocument();
    expect(within(row).getByText('300 MB')).toBeInTheDocument();
  });

  it('dims a version that is not on the board', () => {
    renderPicker(makeApp());

    expect(versionRow('0.3.1')).toHaveClass(styles['row-not-installed']);
    expect(versionRow('0.3.2')).not.toHaveClass(styles['row-not-installed']);
  });
});
