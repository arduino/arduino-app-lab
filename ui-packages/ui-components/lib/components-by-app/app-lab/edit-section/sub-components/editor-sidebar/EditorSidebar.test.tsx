import { AppBrickListItem } from '@cloud-editor-mono/infrastructure';
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ReactElement, useState } from 'react';
import { IntlProvider } from 'react-intl';
import { describe, expect, it, vi } from 'vitest';

import { AppBrickActions } from '../../appLabEditSection.type';
import { EditorSidebar } from './EditorSidebar';
import {
  createAppBrickActions,
  createState,
  EditorSidebarState,
} from './editorSidebar.fixture';

vi.mock('../../../search-in-files/SearchInFiles', () => ({
  SearchInFiles: ({
    focusRequest,
  }: {
    focusRequest?: number;
  }): ReactElement => <div data-testid="search-in-files">{focusRequest}</div>,
}));

vi.mock('react-use', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react-use')>()),
  useMeasure: (): [() => void, { height: number }] => [
    (): void => undefined,
    { height: 400 },
  ],
}));

const renderSection = (
  state = createState(),
  initiallyCollapsed = false,
  appBrickActions = createAppBrickActions(),
): ReturnType<typeof render> => {
  const Section = (): ReactElement => {
    const [isCollapsed, setCollapsed] = useState(initiallyCollapsed);
    return (
      <IntlProvider locale="en">
        <EditorSidebar
          logic={(): EditorSidebarState => state}
          appBrickActions={appBrickActions}
          isCollapsed={isCollapsed}
          toggleCollapsed={(): void => setCollapsed((value) => !value)}
        />
      </IntlProvider>
    );
  };
  return render(<Section />);
};

describe('EditorSidebar activity bar', () => {
  const expectFileSelection = (): void => {
    expect(
      screen.getByText('main.py').closest('[role="button"]')?.className,
    ).toMatch(/selected/);
    expect(
      screen.getByText('README.md').closest('[role="button"]')?.className,
    ).not.toMatch(/selected/);
  };

  it('reopens the selected file from Files while the panel is collapsed', async () => {
    renderSection(createState(), true);
    expect(screen.queryByText('main.py')).toBeNull();

    await userEvent.click(screen.getByRole('button', { name: 'Files' }));

    expect(screen.getByRole('button', { name: 'Collapse' })).toBeVisible();
    expectFileSelection();
  });

  it('keeps the file selection when the toggle closes and reopens the panel', async () => {
    renderSection();
    const user = userEvent.setup();
    expectFileSelection();

    await user.click(screen.getByRole('button', { name: 'Collapse' }));
    expect(screen.queryByText('main.py')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Expand' }));

    expectFileSelection();
  });

  it('opens the Bricks catalogue from the collapsed bar without an add dialog', async () => {
    renderSection(createState(), true);

    await userEvent.click(
      within(screen.getByRole('navigation')).getByRole('button', {
        name: 'Bricks',
      }),
    );

    expect(screen.getByRole('region', { name: 'Bricks' })).toBeVisible();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.queryByText('main.py')).toBeNull();
  });

  it('keeps the active panel pressed in the bar while the sidebar is collapsed', async () => {
    renderSection();
    const user = userEvent.setup();
    const bar = within(screen.getByRole('navigation'));
    await user.click(bar.getByRole('button', { name: 'Bricks' }));

    await user.click(screen.getByRole('button', { name: 'Collapse' }));

    expect(screen.queryByRole('region', { name: 'Bricks' })).toBeNull();
    expect(bar.getByRole('button', { name: 'Bricks' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(bar.getByRole('button', { name: 'Files' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });

  it('preserves collapsed resource sections when the sidebar reopens', async () => {
    renderSection();
    const user = userEvent.setup();
    await user.click(
      screen.getByRole('button', { name: 'Bricks', expanded: true }),
    );
    expect(screen.queryByText('No Bricks added yet')).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Collapse' }));
    await user.click(screen.getByRole('button', { name: 'Expand' }));

    expect(screen.queryByText('No Bricks added yet')).toBeNull();
    await user.click(
      screen.getByRole('button', { name: 'Bricks', expanded: false }),
    );
    expect(screen.getByText('No Bricks added yet')).toBeVisible();
  });

  it('shows file creation and import actions only with the Files view', async () => {
    renderSection(createState(), true);
    const user = userEvent.setup();
    expect(screen.queryByRole('button', { name: 'Add file' })).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Files' }));
    await user.click(screen.getByRole('button', { name: 'Add file' }));

    expect(screen.getByRole('menuitem', { name: 'Create file' })).toBeVisible();
    expect(
      screen.getByRole('menuitem', { name: 'Create new folder' }),
    ).toBeVisible();
    expect(screen.getByRole('menuitem', { name: 'Import file' })).toBeVisible();
    expect(
      screen.getByRole('menuitem', { name: 'Import folder' }),
    ).toBeVisible();
  });

  it('opens the library catalogue from the collapsed bar without an add dialog', async () => {
    const state = createState();
    renderSection(state, true);

    await userEvent.click(
      screen.getByRole('button', { name: 'Sketch libraries' }),
    );

    expect(
      screen.getByRole('region', { name: 'Sketch libraries' }),
    ).toBeVisible();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('retains the action for creating a missing sketch', async () => {
    const state = createState({ hasSketch: false });
    renderSection(state, true);

    await userEvent.hover(
      screen.getByRole('button', { name: 'Sketch libraries' }),
    );
    await userEvent.click(
      await screen.findByRole('button', { name: 'Create sketch folder' }),
    );

    expect(state.addSketch).toHaveBeenCalledOnce();
    expect(
      screen.queryByRole('region', { name: 'Sketch libraries' }),
    ).toBeNull();
  });

  it('retains the network action when the board has no internet', async () => {
    const state = createState({ boardOffline: true });
    renderSection(state, true);

    await userEvent.hover(
      screen.getByRole('button', { name: 'Sketch libraries' }),
    );
    await userEvent.click(
      await screen.findByRole('button', { name: 'CONNECT' }),
    );

    expect(state.openNetworkSettings).toHaveBeenCalledOnce();
    expect(
      screen.queryByRole('region', { name: 'Sketch libraries' }),
    ).toBeNull();
  });

  it('does not open library search while sketch availability is unknown', async () => {
    const state = createState({ hasSketch: undefined });
    renderSection(state, true);
    const button = screen.getByRole('button', { name: 'Sketch libraries' });

    await userEvent.click(button);

    expect(button).toHaveAttribute('aria-disabled', 'true');
    expect(
      screen.queryByRole('region', { name: 'Sketch libraries' }),
    ).toBeNull();
  });

  it('keeps add actions disabled in a read-only example', () => {
    renderSection(createState({ section: 'examples' }), true);

    const buttons = screen.getAllByRole('button', {
      name: "Items can't be added in examples",
    });
    expect(buttons).toHaveLength(2);
    for (const button of buttons) expect(button).toBeDisabled();
  });
});

it('returns to Files after selecting a catalogue without exposing file actions in the catalogue', async () => {
  const state = createState();
  renderSection(state);
  const navigation = within(screen.getByRole('navigation'));
  await userEvent.click(navigation.getByRole('button', { name: 'Bricks' }));
  expect(screen.queryByRole('button', { name: 'Add file' })).toBeNull();
  await userEvent.click(
    screen.getByRole('button', { name: /^Camera Capture/ }),
  );
  expect(state.setSelectedFile).toHaveBeenCalledWith('camera', true);
  await userEvent.click(navigation.getByRole('button', { name: 'Files' }));
  expect(screen.getByRole('button', { name: 'Add file' })).toBeVisible();
});

it('opens a Bricks view row as a permanent tab on double-click', async () => {
  const state = createState();
  renderSection(state);
  await userEvent.click(
    within(screen.getByRole('navigation')).getByRole('button', {
      name: 'Bricks',
    }),
  );

  await userEvent.dblClick(
    screen.getByRole('button', { name: /^Camera Capture/ }),
  );
  expect(state.setSelectedFile).toHaveBeenLastCalledWith('camera');
});

it('passes the drag of a Bricks view row to the editor drop handlers', async () => {
  const onBrickDragStart = vi.fn();
  const onBrickDragEnd = vi.fn();
  renderSection(createState({ onBrickDragStart, onBrickDragEnd }));
  await userEvent.click(
    within(screen.getByRole('navigation')).getByRole('button', {
      name: 'Bricks',
    }),
  );
  const row = screen.getByRole('button', { name: /^Camera Capture/ });

  fireEvent.dragStart(row, { dataTransfer: { setData: vi.fn() } });
  expect(onBrickDragStart).toHaveBeenCalledWith(
    expect.objectContaining({ id: 'camera' }),
  );
  fireEvent.dragEnd(row);
  expect(onBrickDragEnd).toHaveBeenCalledOnce();
});

describe('Brick actions', () => {
  const openBricks = async (): Promise<void> => {
    await userEvent.click(
      within(screen.getByRole('navigation')).getByRole('button', {
        name: 'Bricks',
      }),
    );
  };

  it('adds a Brick inline through addBrick', async () => {
    const appBrickActions = createAppBrickActions();
    renderSection(createState(), false, appBrickActions);
    await openBricks();

    await userEvent.click(screen.getByRole('button', { name: 'Add Camera' }));

    expect(appBrickActions.addBrick).toHaveBeenCalledExactlyOnceWith('camera');
  });

  it('opens the configuration of the Brick being configured', () => {
    const configureAppBrickDialogLogic = vi.fn(() => ({
      confirmAction: vi.fn(),
    }));
    renderSection(
      createState({ configureAppBrickDialogLogic }),
      false,
      createAppBrickActions({ configuringBrickId: 'camera' }),
    );

    expect(configureAppBrickDialogLogic).toHaveBeenCalledWith({
      appId: '',
      brickId: 'camera',
      open: true,
    });
    expect(screen.getByRole('dialog')).toBeVisible();
  });

  it.each([
    { label: 'a local Brick with no author', source: 'local' as const },
    { label: 'a Brick of CLI 0.14', author: 'App' },
  ])('offers Rename for $label', ({ source, author }) => {
    renderSection(
      createState({
        appBricks: [{ id: 'my_brick', name: 'My Brick', source, author }],
      }),
    );

    fireEvent.contextMenu(
      screen.getByRole('button', { name: 'My Brick Custom' }),
    );
    expect(screen.getByRole('menuitem', { name: 'Rename' })).toBeVisible();
  });

  it('offers no Rename for an index Brick', () => {
    renderSection(
      createState({
        appBricks: [
          { id: 'acme:light', name: 'Light', source: 'index', author: 'acme' },
        ],
      }),
    );

    fireEvent.contextMenu(screen.getByRole('button', { name: /^Light/ }));
    expect(screen.getByRole('menuitem', { name: 'Remove' })).toBeVisible();
    expect(
      screen.queryByRole('menuitem', { name: 'Rename' }),
    ).not.toBeInTheDocument();
  });

  it('opens Rename from the Files context menu with the custom Brick', async () => {
    const brick = { id: 'my_brick', name: 'My Brick', author: 'App' };
    const appBrickActions = createAppBrickActions();
    renderSection(createState({ appBricks: [brick] }), false, appBrickActions);

    fireEvent.contextMenu(
      screen.getByRole('button', { name: 'My Brick Custom' }),
    );
    await userEvent.click(screen.getByRole('menuitem', { name: 'Rename' }));

    expect(
      appBrickActions.openRenameAppBrickDialog,
    ).toHaveBeenCalledExactlyOnceWith(brick);
  });
});

describe('Brick removal', () => {
  const customBrick = {
    id: 'im_connector',
    name: 'IM Connector',
    author: 'App',
  };
  const communityBrick = { ...customBrick, author: 'GreenLab' };

  it.each([
    { brick: customBrick, item: 'Delete' },
    { brick: communityBrick, item: 'Remove' },
  ])(
    'opens the dialog with the Brick from $item in the context menu',
    async ({ brick, item }) => {
      const appBrickActions = createAppBrickActions();
      renderSection(
        createState({ appBricks: [brick] }),
        false,
        appBrickActions,
      );

      fireEvent.contextMenu(
        screen.getByRole('button', { name: /^IM Connector/ }),
      );
      await userEvent.click(screen.getByRole('menuitem', { name: item }));

      expect(
        appBrickActions.openDeleteAppBrickDialog,
      ).toHaveBeenCalledExactlyOnceWith(brick);
    },
  );

  const renderDialog = ({
    brick = customBrick,
    ...logic
  }: Partial<
    Omit<ReturnType<AppBrickActions['deleteAppBrickDialogLogic']>, 'brick'>
  > & { brick?: AppBrickListItem }): ReturnType<
    AppBrickActions['deleteAppBrickDialogLogic']
  > => {
    const dialogLogic = {
      brick,
      open: true,
      onOpenChange: vi.fn(),
      confirmAction: vi.fn().mockResolvedValue(true),
      ...logic,
    };
    renderSection(
      createState({ appBricks: [brick] }),
      false,
      createAppBrickActions({ deleteAppBrickDialogLogic: () => dialogLogic }),
    );
    return dialogLogic;
  };

  it('explains that the folder stays, cancels without changes and deletes only the Brick after confirmation', async () => {
    const logic = renderDialog({});

    const dialog = screen.getByRole('dialog', { name: 'Delete custom Brick' });
    expect(within(dialog).getByText('Delete IM Connector?')).toBeVisible();
    expect(dialog).toHaveTextContent(
      'The IM Connector folder stays in this App, but the Brick stops working. Create a Brick with the same name to restore it.',
    );
    expect(within(dialog).getByText('IM Connector').tagName).toBe('STRONG');

    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Cancel' }),
    );
    expect(logic.onOpenChange).toHaveBeenCalledExactlyOnceWith(false);
    expect(logic.confirmAction).not.toHaveBeenCalled();

    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Delete' }),
    );
    await waitFor(() => expect(logic.onOpenChange).toHaveBeenCalledTimes(2));
    expect(logic.confirmAction).toHaveBeenCalledExactlyOnceWith('im_connector');
  });

  it('uses the custom Brick wording for a local Brick with no author', () => {
    renderDialog({
      brick: { id: 'im_connector', name: 'IM Connector', source: 'local' },
    });

    expect(
      screen.getByRole('dialog', { name: 'Delete custom Brick' }),
    ).toBeVisible();
  });

  it('keeps the confirmation open when deleting the Brick fails', async () => {
    const logic = renderDialog({
      confirmAction: vi.fn().mockResolvedValue(false),
    });

    await userEvent.click(screen.getByRole('button', { name: 'Delete' }));

    expect(logic.confirmAction).toHaveBeenCalledExactlyOnceWith('im_connector');
    expect(logic.onOpenChange).not.toHaveBeenCalled();
  });

  it('does not say the Brick stays on the board when it is not installed', () => {
    renderDialog({
      brick: communityBrick,
      appName: 'Snack Sorter',
      isOnBoard: false,
    });

    const dialog = screen.getByRole('dialog', { name: 'Remove Brick' });
    expect(dialog).toHaveTextContent('Snack Sorter won’t use it anymore.');
    expect(dialog).not.toHaveTextContent('stays on your board');
  });

  it('names the Brick and the App when removing a community Brick', async () => {
    const logic = renderDialog({
      brick: communityBrick,
      appName: 'Snack Sorter',
      isOnBoard: true,
    });

    const dialog = screen.getByRole('dialog', { name: 'Remove Brick' });
    expect(
      within(dialog).getByText('Remove IM Connector from Snack Sorter?'),
    ).toBeVisible();
    expect(dialog).toHaveTextContent(
      'The Brick stays on your board, but Snack Sorter won’t use it anymore.',
    );
    expect(dialog).not.toHaveTextContent('folder stays');

    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Remove' }),
    );
    await waitFor(() =>
      expect(logic.onOpenChange).toHaveBeenCalledExactlyOnceWith(false),
    );
    expect(logic.confirmAction).toHaveBeenCalledExactlyOnceWith('im_connector');
  });
});

describe('Files view section actions', () => {
  it.each([
    { section: 'Bricks', action: 'Add Brick' },
    { section: 'Sketch libraries', action: 'Add sketch library' },
  ])('opens $section from its header action', async ({ section, action }) => {
    renderSection();
    const header = within(screen.getByRole('group', { name: section }));

    await userEvent.click(header.getByRole('button', { name: action }));

    expect(screen.getByRole('region', { name: section })).toBeVisible();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('expands Files before creating a file from the header menu', async () => {
    renderSection();
    const user = userEvent.setup();
    const header = within(screen.getByRole('group', { name: 'Files' }));
    await user.click(header.getByRole('button', { name: 'Files' }));
    expect(screen.queryByText('main.py')).toBeNull();

    await user.click(header.getByRole('button', { name: 'Add file' }));

    expect(
      header.getByRole('button', { name: 'Files', hidden: true }),
    ).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('menuitem', { name: 'Create file' })).toBeVisible();
    expect(
      screen.getByRole('menuitem', { name: 'Create new folder' }),
    ).toBeVisible();
    expect(screen.getByRole('menuitem', { name: 'Import file' })).toBeVisible();
    expect(
      screen.getByRole('menuitem', { name: 'Import folder' }),
    ).toBeVisible();
    await user.click(screen.getByRole('menuitem', { name: 'Create file' }));
    expect(screen.getByRole('textbox')).toBeVisible();
  });

  it('keeps the header add actions disabled in examples', () => {
    renderSection(createState({ section: 'examples' }));
    const bricks = within(screen.getByRole('group', { name: 'Bricks' }));
    expect(bricks.getByRole('button', { name: 'Add Brick' })).toBeDisabled();
    for (const name of ['Sketch libraries', 'Files']) {
      const header = within(screen.getByRole('group', { name }));
      expect(
        header.getByRole('button', {
          name: "Items can't be added in examples",
        }),
      ).toBeDisabled();
    }
  });

  it.each([
    { overrides: { hasSketch: false }, action: 'Create sketch folder' },
    { overrides: { boardOffline: true }, action: 'CONNECT' },
  ])(
    'keeps the library header explanation and $action action',
    async ({ overrides, action }) => {
      const state = createState(overrides);
      renderSection(state);
      const header = within(
        screen.getByRole('group', { name: 'Sketch libraries' }),
      );

      await userEvent.hover(
        header.getByRole('button', { name: 'Add sketch library' }),
      );
      await userEvent.click(
        await screen.findByRole('button', { name: action }),
      );

      expect(
        screen.queryByRole('region', { name: 'Sketch libraries' }),
      ).toBeNull();
      if (overrides.hasSketch === false) {
        expect(state.addSketch).toHaveBeenCalledOnce();
        return;
      }
      expect(state.openNetworkSettings).toHaveBeenCalledOnce();
    },
  );
});

describe('Search in files view', () => {
  const searchInFilesLogic = vi.fn() as unknown as NonNullable<
    EditorSidebarState['searchInFilesLogic']
  >;
  const searchButton = (): HTMLElement =>
    within(screen.getByRole('navigation')).getByRole('button', {
      name: /^Search in files/,
    });

  it('has no Search button when the host passes no search logic', () => {
    renderSection();

    expect(
      within(screen.getByRole('navigation')).queryByRole('button', {
        name: /^Search in files/,
      }),
    ).toBeNull();
  });

  it('shows the search view in place of Files from the activity bar', async () => {
    renderSection(createState({ searchInFilesLogic }));

    await userEvent.click(searchButton());

    expect(screen.getByTestId('search-in-files')).toBeVisible();
    expect(searchButton()).toHaveAttribute('aria-pressed', 'true');
    expect(screen.queryByText('main.py')).toBeNull();
  });

  it('opens the search view on a host request, expanding a collapsed sidebar', () => {
    const appBrickActions = createAppBrickActions();
    const Section = ({ request }: { request?: number }): ReactElement => {
      const [isCollapsed, setCollapsed] = useState(true);
      const state = createState({
        searchInFilesLogic,
        searchInFilesRequest: request,
      });
      return (
        <IntlProvider locale="en">
          <EditorSidebar
            logic={(): EditorSidebarState => state}
            appBrickActions={appBrickActions}
            isCollapsed={isCollapsed}
            toggleCollapsed={(): void => setCollapsed((value) => !value)}
          />
        </IntlProvider>
      );
    };
    const { rerender } = render(<Section />);
    expect(screen.queryByTestId('search-in-files')).toBeNull();

    rerender(<Section request={1} />);

    expect(screen.getByTestId('search-in-files')).toHaveTextContent('1');
    expect(screen.getByRole('button', { name: 'Collapse' })).toBeVisible();
  });
});
