import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ReactElement, useState } from 'react';
import { IntlProvider } from 'react-intl';
import { describe, expect, it, vi } from 'vitest';

import { BrickVersionRow, BrickVersionsState } from '../../../BrickDetail.type';
import { makeVersions, rows } from './versionsTab.fixture';
import { VersionsTable } from './VersionsTable';

const renderTable = (
  versions: BrickVersionsState,
  isBrickUsedByApps = false,
): void => {
  render(
    <IntlProvider locale="en">
      <VersionsTable
        brickName="Camera"
        versions={versions}
        isBrickUsedByApps={isBrickUsedByApps}
      />
    </IntlProvider>,
  );
};

// What the board sends today: no size, date or Apps per version.
const lastInstalledRowsWithoutUsage: BrickVersionRow[] = rows.map(
  ({ version, isLatest }) => ({
    version,
    isLatest,
    isInstalled: isLatest,
  }),
);

const openUninstall = async (version: string): Promise<HTMLElement> => {
  await userEvent.click(
    screen.getByRole('button', {
      name: `Actions for ${version}`,
      hidden: true,
    }),
  );
  await userEvent.click(
    screen.getByRole('menuitem', { name: `Uninstall ${version}` }),
  );
  return screen.findByRole('dialog');
};

describe('VersionsTable', () => {
  it('warns on a version its author removed', async () => {
    renderTable(
      makeVersions({
        rows: rows.map((row) =>
          row.version === '0.3.2' ? { ...row, isOrphan: true } : row,
        ),
      }),
    );

    const row = screen.getByRole('row', { name: /^0\.3\.2/ });
    const warning = within(row).getByRole('img', {
      name: 'The author removed version 0.3.2',
    });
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

  it('hides the date, size and Used by columns when no row has them', async () => {
    renderTable(
      makeVersions({
        rows: rows.map(({ version, isInstalled, isLatest }) => ({
          version,
          isInstalled,
          isLatest,
        })),
      }),
    );

    const headers = screen
      .getAllByRole('columnheader')
      .map((header) => header.textContent);
    expect(headers).not.toContain('Size');
    expect(headers).not.toContain('Used by');
    const [, latestRow] = screen.getAllByRole('row');
    expect(within(latestRow).getAllByRole('gridcell')).toHaveLength(1);

    const dialog = await openUninstall('0.3.2');
    expect(dialog).toHaveTextContent(
      'An App that uses this version won’t run until you install it again or pick another version.',
    );
    expect(dialog).not.toHaveTextContent('You free');
  });

  it('shows a Latest row with no badge and no action, above the versions', () => {
    renderTable(makeVersions());

    const [, latestRow, firstVersionRow] = screen.getAllByRole('row');
    expect(latestRow).toHaveTextContent('Latest (0.4.0)');
    expect(within(latestRow).getByText('300 MB')).toBeInTheDocument();
    expect(
      within(latestRow).getByText('Plant moisture alerts'),
    ).toBeInTheDocument();
    expect(within(latestRow).queryByRole('button')).not.toBeInTheDocument();
    expect(firstVersionRow).toHaveTextContent('0.4.0');
    expect(firstVersionRow).not.toHaveTextContent('Latest');
  });

  it('lists each version with its size and the Apps pinned to it', () => {
    renderTable(
      makeVersions({
        rows: rows.map((row) =>
          row.version === '0.3.2'
            ? { ...row, pinnedBy: ['Snack Sorter'] }
            : row,
        ),
      }),
    );

    const latestVersion = screen
      .getByText('0.4.0', { selector: 'span' })
      .closest('[role="row"]') as HTMLElement;
    expect(within(latestVersion).getByText('—')).toBeInTheDocument();
    const pinned = screen
      .getByText('0.3.2')
      .closest('[role="row"]') as HTMLElement;
    expect(within(pinned).getByText('200 MB')).toBeInTheDocument();
    expect(within(pinned).getByText('Snack Sorter')).toBeInTheDocument();
  });

  it('installs a version that is not on the board', async () => {
    const versions = makeVersions();
    renderTable(versions);

    await userEvent.click(
      screen.getByRole('button', { name: 'Install 0.3.1' }),
    );

    expect(versions.install).toHaveBeenCalledWith('0.3.1');
  });

  it('disables the install buttons while the board is offline', async () => {
    const versions = makeVersions();
    render(
      <IntlProvider locale="en">
        <VersionsTable
          brickName="Camera"
          versions={versions}
          isBrickUsedByApps={false}
          isInstallDisabled
        />
      </IntlProvider>,
    );

    const button = screen.getByRole('button', { name: 'Install 0.3.1' });
    expect(button).toBeDisabled();
    await userEvent.click(button);

    expect(versions.install).not.toHaveBeenCalled();
  });

  it('shows Installing… while the version installs', () => {
    renderTable(makeVersions({ pendingVersions: ['0.3.1'] }));

    const button = screen.getByRole('button', { name: 'Install 0.3.1' });
    expect(button).toBeDisabled();
    expect(button).toHaveTextContent('Installing…');
  });

  it('warns that Apps stop running when a used version is uninstalled', async () => {
    const versions = makeVersions();
    renderTable(versions);

    const dialog = await openUninstall('0.4.0');

    expect(
      within(dialog).getByText('Uninstall “Camera” 0.4.0?'),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText(
        'One or more Apps use this version: they won’t run until you install it again or pick another version. You free 300 MB on Kitchen board.',
      ),
    ).toBeInTheDocument();
    await userEvent.click(
      within(dialog).getByRole('button', { name: /^Uninstall/ }),
    );

    await waitFor(() =>
      expect(versions.uninstall).toHaveBeenCalledWith('0.4.0'),
    );
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
  });

  it('warns for a version used only by Apps with no name', async () => {
    renderTable(
      makeVersions({
        rows: rows.map((row) =>
          row.version === '0.3.2' ? { ...row, usedByAppCount: 1 } : row,
        ),
      }),
    );

    const dialog = await openUninstall('0.3.2');

    expect(
      within(dialog).getByText(
        'One or more Apps use this version: they won’t run until you install it again or pick another version. You free 200 MB on Kitchen board.',
      ),
    ).toBeInTheDocument();
  });

  it('says no App uses a version that is not used', async () => {
    renderTable(makeVersions());

    const dialog = await openUninstall('0.3.2');

    expect(
      within(dialog).getByText(
        'No App uses this version. You free 200 MB on Kitchen board. You can install it again later.',
      ),
    ).toBeInTheDocument();
  });

  it('warns that the last installed version removes the Brick', async () => {
    renderTable(
      makeVersions({
        rows: rows.map((row) => ({ ...row, isInstalled: row.isLatest })),
      }),
    );

    const dialog = await openUninstall('0.4.0');

    expect(
      within(dialog).getByText(/This is the last installed version/),
    ).toBeInTheDocument();
  });

  it('warns on the last installed version when Apps use the Brick, with no usage per version', async () => {
    renderTable(makeVersions({ rows: lastInstalledRowsWithoutUsage }), true);

    const dialog = await openUninstall('0.4.0');

    expect(dialog).toHaveTextContent(
      'One or more Apps use this Brick: they won’t run until you install it again.',
    );
  });

  it('does not warn on the last installed version when no App uses the Brick', async () => {
    renderTable(makeVersions({ rows: lastInstalledRowsWithoutUsage }), false);

    const dialog = await openUninstall('0.4.0');

    expect(dialog).toHaveTextContent(/This is the last installed version/);
    expect(dialog).not.toHaveTextContent('One or more Apps use this Brick');
  });

  it('keeps the dialog text while the rows refetch during the uninstall', async () => {
    let finishUninstall = (): void => undefined;
    let setTableRows = (_: BrickVersionRow[]): void => undefined;
    const uninstall = vi.fn(
      (version: string) =>
        new Promise<void>((resolve) => {
          setTableRows(
            rows.map((row) =>
              row.version === version ? { ...row, isInstalled: false } : row,
            ),
          );
          finishUninstall = resolve;
        }),
    );
    const Host = (): ReactElement => {
      const [tableRows, setRows] = useState(rows);
      setTableRows = setRows;
      return (
        <VersionsTable
          brickName="Camera"
          versions={makeVersions({ rows: tableRows, uninstall })}
          isBrickUsedByApps={false}
        />
      );
    };
    render(
      <IntlProvider locale="en">
        <Host />
      </IntlProvider>,
    );

    const dialog = await openUninstall('0.3.2');
    await userEvent.click(
      within(dialog).getByRole('button', { name: /^Uninstall/ }),
    );

    await waitFor(() => expect(uninstall).toHaveBeenCalledWith('0.3.2'));
    expect(
      within(dialog).getByText(
        'No App uses this version. You free 200 MB on Kitchen board. You can install it again later.',
      ),
    ).toBeInTheDocument();
    expect(
      within(dialog).queryByText(/This is the last installed version/),
    ).not.toBeInTheDocument();

    await act(async () => finishUninstall());
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
  });

  it('keeps the row with Install, and the Apps on Latest, after an uninstall', () => {
    renderTable(
      makeVersions({
        rows: rows.map((row) =>
          row.version === '0.4.0' ? { ...row, isInstalled: false } : row,
        ),
      }),
    );

    const [, latestRow] = screen.getAllByRole('row');
    const row = screen
      .getByText('0.4.0', { selector: 'span' })
      .closest('[role="row"]') as HTMLElement;
    expect(
      within(row).getByRole('button', { name: 'Install 0.4.0' }),
    ).toBeInTheDocument();
    expect(
      within(latestRow).getByText('Plant moisture alerts'),
    ).toBeInTheDocument();
  });
});
