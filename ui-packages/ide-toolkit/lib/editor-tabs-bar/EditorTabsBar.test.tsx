import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import {
  EditorComponentsProvider,
  EditorIconButtonProps,
} from '../editor-components';
import EditorTabsBar from './EditorTabsBar';
import { SelectableFileData, TabsBarLogic } from './EditorTabsBar.type';

// jsdom has no layout engine and no ResizeObserver; useTabsBarScroll needs one.
class ResizeObserverStub {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}
vi.stubGlobal('ResizeObserver', ResizeObserverStub);

const tabsBarLogic: TabsBarLogic = () => ({
  tabs: [],
  selectTab: vi.fn(),
  selectSecretsTab: vi.fn(),
  closeTab: vi.fn(),
  updateTabOrder: vi.fn(),
  validateFileName: vi.fn(),
  makeUniqueFileName: vi.fn(),
  addFile: vi.fn(),
  renameFile: vi.fn(),
  deleteFile: vi.fn(),
  replaceFileNameInvalidCharacters: (name: string) => name,
  getFileIcon: () => undefined,
  isExampleSketchRoute: false,
  hasSetHeightOnHover: false,
  isReadOnly: false,
});

const renderBar = (
  props: Partial<React.ComponentProps<typeof EditorTabsBar>> = {},
  wrapper?: React.FC<{ children: React.ReactNode }>,
): ReturnType<typeof render> =>
  render(<EditorTabsBar tabsBarLogic={tabsBarLogic} {...props} />, {
    wrapper,
  });

describe('EditorTabsBar toggles', () => {
  it('calls onToggle when the split toggle is pressed', () => {
    const onToggle = vi.fn();
    renderBar({ splitToggle: { label: 'Split view', onToggle } });

    fireEvent.click(screen.getByRole('button', { name: 'Split view' }));

    expect(onToggle).toHaveBeenCalledTimes(1);
    expect(onToggle).toHaveBeenCalledWith();
  });

  it('marks the agent toggle as pressed only while the panel is open', () => {
    const { rerender } = renderBar({
      agentPanel: { label: 'Agent', isOpen: false, onToggle: vi.fn() },
    });
    expect(screen.getByRole('button', { name: 'Agent' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );

    rerender(
      <EditorTabsBar
        tabsBarLogic={tabsBarLogic}
        agentPanel={{ label: 'Agent', isOpen: true, onToggle: vi.fn() }}
      />,
    );
    expect(screen.getByRole('button', { name: 'Agent' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('does not call onToggle when the split toggle is disabled', () => {
    const onToggle = vi.fn();
    renderBar({
      splitToggle: { label: 'Split view', disabled: true, onToggle },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Split view' }));

    expect(onToggle).not.toHaveBeenCalled();
  });

  it('renders the host IconButton when one is injected', () => {
    const received: EditorIconButtonProps[] = [];
    const HostIconButton: React.FC<EditorIconButtonProps> = (
      props: EditorIconButtonProps,
    ) => {
      const { label, onPress } = props;
      received.push(props);
      return (
        <button data-testid="host-button" onClick={onPress}>
          {label}
        </button>
      );
    };
    const onToggle = vi.fn();
    renderBar(
      {
        splitToggle: { label: 'Split view', onToggle },
        agentPanel: { label: 'Agent', isOpen: true, onToggle: vi.fn() },
      },
      ({ children }) => (
        <EditorComponentsProvider components={{ IconButton: HostIconButton }}>
          {children}
        </EditorComponentsProvider>
      ),
    );

    expect(screen.getAllByTestId('host-button')).toHaveLength(2);
    expect(received.at(-1)).toMatchObject({ label: 'Agent', isPressed: true });
    fireEvent.click(screen.getByRole('button', { name: 'Split view' }));
    expect(onToggle).toHaveBeenCalledTimes(1);
  });
});

describe('EditorTabsBar tab menu', () => {
  vi.stubGlobal(
    'DOMRect',
    class {
      constructor(
        public x = 0,
        public y = 0,
        public width = 0,
        public height = 0,
      ) {}

      get top(): number {
        return this.y;
      }

      get left(): number {
        return this.x;
      }

      get right(): number {
        return this.x + this.width;
      }

      get bottom(): number {
        return this.y + this.height;
      }
    },
  );

  const file = (name: string): SelectableFileData => ({
    fileId: name,
    fileFullName: name,
    fileName: name.split('.')[0],
    fileExtension: name.split('.')[1],
    tags: [],
  });

  const renderTabs = (
    overrides: Partial<ReturnType<TabsBarLogic>> = {},
  ): ReturnType<TabsBarLogic> => {
    const logic = {
      ...tabsBarLogic(),
      tabs: [file('main.py'), file('utils.py')],
      closeTab: vi.fn(),
      onSplitRight: vi.fn(),
      ...overrides,
    };
    render(<EditorTabsBar tabsBarLogic={(): typeof logic => logic} />);
    return logic;
  };

  const openMenu = (tabName: string): void => {
    fireEvent.contextMenu(
      screen.getByRole('tab', { name: new RegExp(tabName) }),
    );
  };

  it('opens on right-click with the tab actions', () => {
    renderTabs();

    openMenu('main.py');

    expect(screen.getByRole('menu', { name: 'Tab actions' })).toBeVisible();
    expect(
      screen.getAllByRole('menuitem').map((item) => item.textContent),
    ).toEqual(expect.arrayContaining(['Close', 'Close Others', 'Split Right']));
    expect(
      screen.getByRole('menuitem', { name: 'Close to the Left' }),
    ).toHaveAttribute('aria-disabled', 'true');
  });

  it('closes the tab from the menu', async () => {
    const { closeTab } = renderTabs();
    openMenu('utils.py');

    await userEvent.click(screen.getByRole('menuitem', { name: 'Close' }));

    expect(closeTab).toHaveBeenCalledWith('utils.py');
  });

  it('opens the tab in the split panel', async () => {
    const { onSplitRight } = renderTabs();
    openMenu('main.py');

    await userEvent.click(
      screen.getByRole('menuitem', { name: 'Split Right' }),
    );

    expect(onSplitRight).toHaveBeenCalledWith('main.py');
  });

  it('disables Close Others when there is one tab', () => {
    renderTabs({ tabs: [file('main.py')] });

    openMenu('main.py');

    expect(
      screen.getByRole('menuitem', { name: 'Close Others' }),
    ).toHaveAttribute('aria-disabled', 'true');
  });
});
