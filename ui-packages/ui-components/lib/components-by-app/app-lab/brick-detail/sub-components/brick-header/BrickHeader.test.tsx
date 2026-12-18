import { TechnologyBranch } from '@cloud-editor-mono/images/assets/icons';
import { BrickDetails } from '@cloud-editor-mono/infrastructure';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { IntlProvider } from 'react-intl';
import { describe, expect, it, vi } from 'vitest';

import { BrickHeader } from './BrickHeader';

const brick: BrickDetails = {
  id: 'arduino:object_detection',
  name: 'Object detection',
  author: 'Arduino',
  category: 'video',
  compatible_models: [{ id: 'yolox', name: 'YOLOX' }],
};

const renderHeader = (
  value: BrickDetails = brick,
  showInstallStatus = false,
  onUninstall?: () => void,
  boardName?: string,
): void => {
  render(
    <IntlProvider locale="en">
      <BrickHeader
        brick={value}
        showInstallStatus={showInstallStatus}
        onUninstall={onUninstall}
        boardName={boardName}
      />
    </IntlProvider>,
  );
};

const menuButton = (): HTMLElement =>
  screen.getByRole('button', { name: 'Brick actions', hidden: true });

const installed: BrickDetails = {
  ...brick,
  id: 'greenlab:object_detection',
  author: 'GreenLab',
  source: 'index',
  status: 'installed',
};

describe('BrickHeader', () => {
  it('shows the name, the AI badge and the author', () => {
    renderHeader();

    expect(screen.getByText('Object detection')).toBeInTheDocument();
    expect(screen.getByText('AI')).toBeInTheDocument();
    expect(screen.getByText('Arduino')).toBeInTheDocument();
  });

  it('shows no author line when the brick has no author', () => {
    renderHeader({ ...brick, author: undefined });

    expect(screen.queryByText('Arduino')).not.toBeInTheDocument();
  });

  it('shows Installed for an installed brick when asked to', () => {
    renderHeader({ ...brick, status: 'installed' }, true);

    expect(screen.getByText('Installed')).toBeInTheDocument();
  });

  it('shows no Installed status unless asked to', () => {
    renderHeader({ ...brick, status: 'installed' });

    expect(screen.queryByText('Installed')).not.toBeInTheDocument();
  });

  it('shows no Installed status for a brick that is not installed', () => {
    renderHeader({ ...brick, status: 'not_found' }, true);

    expect(screen.queryByText('Installed')).not.toBeInTheDocument();
  });

  it('shows the Brick menu only next to Installed', () => {
    renderHeader(installed, true);
    expect(menuButton()).toBeInTheDocument();
  });

  it('shows Installed with no Brick menu for an Arduino Brick', () => {
    renderHeader({ ...brick, source: 'builtin', status: 'installed' }, true);

    expect(screen.getByText('Installed')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Brick actions', hidden: true }),
    ).not.toBeInTheDocument();
  });

  it('shows no Brick menu for an Arduino Brick from a CLI with no source', () => {
    renderHeader({ ...brick, status: 'installed' }, true);

    expect(screen.getByText('Installed')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Brick actions', hidden: true }),
    ).not.toBeInTheDocument();
  });

  it('shows no Brick menu without the install status', () => {
    renderHeader(installed);

    expect(
      screen.queryByRole('button', { name: 'Brick actions', hidden: true }),
    ).not.toBeInTheDocument();
  });

  it('disables Uninstall Brick when no handler is passed', async () => {
    renderHeader(installed, true);

    await userEvent.click(menuButton());

    expect(
      screen.getByRole('menuitem', { name: 'Uninstall Brick' }),
    ).toHaveAttribute('aria-disabled', 'true');
  });

  const openUninstallDialog = async (): Promise<HTMLElement> => {
    await userEvent.click(menuButton());
    await userEvent.click(
      screen.getByRole('menuitem', { name: 'Uninstall Brick' }),
    );
    return screen.findByRole('dialog');
  };

  it('asks for confirmation before calling onUninstall', async () => {
    const onUninstall = vi.fn();
    renderHeader(installed, true, onUninstall);

    const dialog = await openUninstallDialog();

    expect(
      within(dialog).getByText('Uninstall “Object detection”?'),
    ).toBeInTheDocument();
    expect(onUninstall).not.toHaveBeenCalled();

    await userEvent.click(
      // The button's icon adds a hidden copy of its label to the name.
      within(dialog).getByRole('button', { name: /^Uninstall Brick/ }),
    );

    await waitFor(() => expect(onUninstall).toHaveBeenCalledTimes(1));
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
  });

  it('does not uninstall when the dialog is cancelled', async () => {
    const onUninstall = vi.fn();
    renderHeader(installed, true, onUninstall);

    const dialog = await openUninstallDialog();
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Cancel' }),
    );

    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    expect(onUninstall).not.toHaveBeenCalled();
  });

  it('warns in the dialog only when Apps use the Brick', async () => {
    renderHeader(
      { ...installed, used_by_apps: [{ id: 'a1', name: 'Plant monitor' }] },
      true,
      vi.fn(),
    );

    const dialog = await openUninstallDialog();

    expect(dialog).toHaveTextContent(
      'All installed versions will be removed from the board. One or more Apps use versions of this Brick: they won’t run until you install them again.',
    );
  });

  it('names the board in the dialog when its name is known', async () => {
    renderHeader(
      { ...installed, used_by_apps: [] },
      true,
      vi.fn(),
      'Christine',
    );

    const dialog = await openUninstallDialog();

    expect(dialog).toHaveTextContent(
      'All installed versions will be removed from Christine.',
    );
  });

  it('does not warn in the dialog when no App uses the Brick', async () => {
    renderHeader({ ...installed, used_by_apps: [] }, true, vi.fn());

    const dialog = await openUninstallDialog();

    expect(dialog).toHaveTextContent(
      'All installed versions will be removed from the board.',
    );
    expect(dialog).not.toHaveTextContent('One or more Apps');
  });

  it('names the Brick by its ID in the dialog when it has no name', async () => {
    renderHeader({ ...installed, name: undefined }, true, vi.fn());

    const dialog = await openUninstallDialog();

    expect(
      within(dialog).getByText('Uninstall “greenlab:object_detection”?'),
    ).toBeInTheDocument();
  });

  it('shows no AI badge for a brick with no compatible models', () => {
    renderHeader({ ...brick, compatible_models: [] });

    expect(screen.queryByText('AI')).not.toBeInTheDocument();
  });
});

describe('BrickHeader third-party info', () => {
  const infoButton = (): HTMLElement | null =>
    screen.queryByRole('button', { name: 'Third-party Brick' });

  const thirdParty: BrickDetails = {
    ...brick,
    id: 'greenlab:plant_moisture',
    author: 'GreenLab',
  };

  it.each([
    ['Arduino', 'Arduino'],
    ['a custom Brick', 'App'],
    ['no author', undefined],
  ])('shows no info button for %s', (_, author) => {
    renderHeader({ ...brick, author });

    expect(infoButton()).not.toBeInTheDocument();
  });

  it('shows no info button for a built-in Brick', () => {
    renderHeader({ ...thirdParty, source: 'builtin' });

    expect(infoButton()).not.toBeInTheDocument();
  });

  it('shows the info button for an index Brick with no author', () => {
    renderHeader({ ...brick, author: undefined, source: 'index' });

    expect(infoButton()).toBeInTheDocument();
  });

  it('opens the popover on keyboard focus and closes it on Escape', async () => {
    renderHeader(thirdParty);
    const tooltip = screen.getByRole('tooltip', { hidden: true });
    expect(tooltip).toHaveTextContent('Third-party Brick');
    expect(tooltip).toHaveTextContent(
      'This Brick is not developed or maintained by Arduino.',
    );
    expect(infoButton()).toHaveAttribute('aria-describedby', tooltip.id);
    expect(tooltip.className).not.toMatch(/tooltip-show/);

    await userEvent.tab();
    expect(infoButton()).toHaveFocus();
    expect(tooltip.className).toMatch(/tooltip-show/);

    await userEvent.keyboard('{Escape}');
    expect(tooltip.className).not.toMatch(/tooltip-show/);
  });

  it('opens the popover on click and closes it on a second click', async () => {
    renderHeader(thirdParty);
    const tooltip = screen.getByRole('tooltip', { hidden: true });
    const button = infoButton() as HTMLElement;
    // Clicks only: hover would open the popover on its own.
    const user = userEvent.setup({ skipHover: true });

    await user.click(button);
    expect(button).toHaveFocus();
    expect(tooltip.className).toMatch(/tooltip-show/);

    await user.click(button);
    expect(tooltip.className).not.toMatch(/tooltip-show/);
  });

  it('opens the popover on hover', async () => {
    renderHeader(thirdParty);

    const tooltip = screen.getByRole('tooltip', { hidden: true });

    await userEvent.hover(infoButton() as HTMLElement);

    await waitFor(() => expect(tooltip.className).toMatch(/tooltip-show/));
  });
});

describe('BrickHeader in the editor', () => {
  type AppControls = NonNullable<
    React.ComponentProps<typeof BrickHeader>['appControls']
  >;

  const renderEditorHeader = (overrides: Partial<AppControls> = {}): void => {
    const appControls: AppControls = {
      appName: 'Snack Sorter',
      isAdded: false,
      isPending: false,
      isReadOnly: false,
      onAdd: vi.fn(),
      onRemove: vi.fn(),
      ...overrides,
    };
    render(
      <IntlProvider locale="en">
        <BrickHeader brick={installed} appControls={appControls} />
      </IntlProvider>,
    );
  };

  const addButton = (): HTMLElement | null =>
    screen.queryByRole('button', {
      name: 'Add Object detection to Snack Sorter',
    });

  it('calls onAdd from Add for a Brick the App does not use', async () => {
    const onAdd = vi.fn();
    renderEditorHeader({ onAdd });

    await userEvent.click(addButton() as HTMLElement);

    expect(onAdd).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('Added')).not.toBeInTheDocument();
  });

  it('disables Add while the Brick is being added', () => {
    renderEditorHeader({ isPending: true });

    expect(addButton()).toBeDisabled();
    expect(addButton()).toHaveTextContent('Adding…');
  });

  it('shows Downloading… while Add installs the Brick on the board', () => {
    renderEditorHeader({ isPending: true, isDownloading: true });

    expect(addButton()).toBeDisabled();
    expect(addButton()).toHaveTextContent('Downloading…');
  });

  it('shows Added and removes the Brick from the App menu', async () => {
    const onRemove = vi.fn();
    renderEditorHeader({ isAdded: true, onRemove });

    expect(screen.getByText('Added')).toBeInTheDocument();
    expect(addButton()).not.toBeInTheDocument();
    await userEvent.click(menuButton());
    await userEvent.click(
      screen.getByRole('menuitem', { name: 'Remove from Snack Sorter' }),
    );

    expect(onRemove).toHaveBeenCalledTimes(1);
  });

  it('shows Added without the menu in a read-only App', () => {
    renderEditorHeader({ isAdded: true, isReadOnly: true });

    expect(screen.getByText('Added')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Brick actions', hidden: true }),
    ).not.toBeInTheDocument();
  });

  it('shows no Add in a read-only App', () => {
    renderEditorHeader({ isReadOnly: true });

    expect(addButton()).not.toBeInTheDocument();
  });

  it('shows no Installed status in the editor', () => {
    renderEditorHeader({ isAdded: true });

    expect(screen.queryByText('Installed')).not.toBeInTheDocument();
  });

  it('puts Review versions above Remove from the App', async () => {
    const onReviewVersions = vi.fn();
    renderEditorHeader({ isAdded: true, onReviewVersions });

    await userEvent.click(menuButton());
    expect(
      screen.getAllByRole('menuitem').map((item) => item.textContent),
    ).toEqual(['Review versions', 'Remove from Snack Sorter']);
    await userEvent.click(
      screen.getByRole('menuitem', { name: 'Review versions' }),
    );

    expect(onReviewVersions).toHaveBeenCalledTimes(1);
  });

  it('puts a divider between Review versions and Remove from the App', async () => {
    renderEditorHeader({ isAdded: true, onReviewVersions: vi.fn() });

    await userEvent.click(menuButton());
    expect(
      [...screen.getByRole('menu').children].map((child) =>
        child.getAttribute('role'),
      ),
    ).toEqual(['menuitem', 'separator', 'menuitem']);
  });

  it('shows the Technology/Branch icon on Review versions', async () => {
    const { container: expected } = render(<TechnologyBranch />);
    const expectedPaths = expected.querySelector('svg')?.innerHTML;
    expected.remove();
    renderEditorHeader({ isAdded: true, onReviewVersions: vi.fn() });

    await userEvent.click(menuButton());
    const icon = screen
      .getByRole('menuitem', { name: 'Review versions' })
      .querySelector('svg');

    expect(expectedPaths).toBeTruthy();
    expect(icon?.innerHTML).toBe(expectedPaths);
  });

  it('shows no divider when Remove from the App is the only item', async () => {
    renderEditorHeader({ isAdded: true });

    await userEvent.click(menuButton());
    expect(screen.getByRole('menu')).toBeInTheDocument();
    expect(screen.queryByRole('separator')).not.toBeInTheDocument();
  });
});

describe('BrickHeader install state', () => {
  it('shows Install for a Brick that is not on the board', async () => {
    const onInstall = vi.fn();
    render(
      <IntlProvider locale="en">
        <BrickHeader
          brick={{ ...brick, status: 'not-installed' }}
          showInstallStatus
          onInstall={onInstall}
        />
      </IntlProvider>,
    );

    expect(screen.queryByText('Installed')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Install' }));

    expect(onInstall).toHaveBeenCalledTimes(1);
  });

  it('shows Installing… while the Brick installs', () => {
    render(
      <IntlProvider locale="en">
        <BrickHeader
          brick={{ ...brick, status: 'not-installed' }}
          showInstallStatus
          onInstall={vi.fn()}
          isInstalling
        />
      </IntlProvider>,
    );

    expect(screen.getByRole('button', { name: 'Installing…' })).toBeDisabled();
  });

  it('names the total size in the Uninstall Brick dialog', async () => {
    render(
      <IntlProvider locale="en">
        <BrickHeader
          brick={installed}
          showInstallStatus
          onUninstall={vi.fn()}
          boardName="Kitchen board"
          uninstallSize="2.4 GB"
        />
      </IntlProvider>,
    );

    await userEvent.click(menuButton());
    await userEvent.click(
      screen.getByRole('menuitem', { name: 'Uninstall Brick' }),
    );
    const dialog = await screen.findByRole('dialog');

    expect(
      within(dialog).getByText(
        'All installed versions will be removed from Kitchen board (2.4 GB).',
      ),
    ).toBeInTheDocument();
  });

  it('keeps the size in the dialog text while the uninstall runs', async () => {
    let finish = (): void => undefined;
    const onUninstall = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        }),
    );
    const header = (size?: string): React.ReactElement => (
      <IntlProvider locale="en">
        <BrickHeader
          brick={installed}
          showInstallStatus
          onUninstall={onUninstall}
          boardName="Kitchen board"
          uninstallSize={size}
        />
      </IntlProvider>
    );
    const { rerender } = render(header('2.4 GB'));
    const withSize =
      'All installed versions will be removed from Kitchen board (2.4 GB).';

    await userEvent.click(menuButton());
    await userEvent.click(
      screen.getByRole('menuitem', { name: 'Uninstall Brick' }),
    );
    const dialog = await screen.findByRole('dialog');
    await userEvent.click(
      within(dialog).getByRole('button', { name: /^Uninstall Brick/ }),
    );
    // The refetch after the uninstall marks no version installed.
    rerender(header(undefined));

    expect(within(dialog).getByText(withSize)).toBeInTheDocument();

    finish();
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    rerender(header('2.4 GB'));
    await userEvent.click(menuButton());
    await userEvent.click(
      screen.getByRole('menuitem', { name: 'Uninstall Brick' }),
    );
    rerender(header('1 GB'));

    expect(
      within(await screen.findByRole('dialog')).getByText(
        'All installed versions will be removed from Kitchen board (1 GB).',
      ),
    ).toBeInTheDocument();
  });

  it('shows the version after the author', () => {
    render(
      <IntlProvider locale="en">
        <BrickHeader brick={brick} version="0.4.0" />
      </IntlProvider>,
    );

    expect(screen.getByText('0.4.0')).toBeInTheDocument();
  });
});
