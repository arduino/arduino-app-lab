import { act, render } from '@testing-library/react';
import { ReactElement } from 'react';
import { PanelImperativeHandle } from 'react-resizable-panels';
import { describe, expect, it, vi } from 'vitest';

import { useWorkspacePanel } from '../workspace-layout/hooks/useWorkspacePanel';
import MultipleConsolePanel from './MultipleConsolePanel';
import { ConsolePanelProps } from './multipleConsolePanel.type';

vi.mock(
  '@cloud-editor-mono/ui-components/lib/components-by-app/app-lab',
  () => ({
    Button: (): null => null,
    ButtonAppearance: {},
    ButtonSize: {},
    ButtonVariant: {},
    CONSOLE_SOURCE_KEYS: {
      STARTUP: 'startup',
      SERIAL_MONITOR: 'serial-monitor',
      PYTHON: 'main',
    },
    IconButton: (): null => null,
    ProgressBar: (): null => null,
    Tabs: (): null => null,
    useI18n: (): { formatMessage: () => string } => ({
      formatMessage: (): string => '',
    }),
  }),
);

interface PanelState {
  isCollapsed: boolean;
  isAppStarting?: boolean;
  isAppStopping?: boolean;
}

const busyLogic =
  (busy: Pick<PanelState, 'isAppStarting' | 'isAppStopping'>) =>
  (): ReturnType<ConsolePanelProps['multipleConsolePanelLogic']> => ({
    showLogs: true,
    consoleTabs: [],
    consoleSources: {},
    setActiveTab: vi.fn(),
    consoleTabLogic: vi.fn(),
    clipboard: { writeText: vi.fn() },
    useWebWorker: false,
    isAppStarting: busy.isAppStarting ?? false,
    isAppStopping: busy.isAppStopping ?? false,
  });

const renderPanel = (
  initial: PanelState,
): {
  toggleCollapse: ReturnType<typeof vi.fn>;
  update: (state: PanelState) => void;
} => {
  const toggleCollapse = vi.fn();
  const props = (state: PanelState): ConsolePanelProps => ({
    isCollapsed: state.isCollapsed,
    toggleCollapse,
    multipleConsolePanelLogic: busyLogic(state),
  });

  const { rerender } = render(<MultipleConsolePanel {...props(initial)} />);
  return {
    toggleCollapse,
    update: (state): void => {
      rerender(<MultipleConsolePanel {...props(state)} />);
    },
  };
};

// Mounts through the real `useWorkspacePanel`. react-resizable-panels hands
// over the panel handle after the first render and reports the size later
// from a ResizeObserver, so the first render sees a placeholder state.
const renderWithWorkspacePanel = (
  busy: Pick<PanelState, 'isAppStarting' | 'isAppStopping'>,
): {
  handle: PanelImperativeHandle;
  attachPanel: () => void;
} => {
  let collapsed = true;
  const handle: PanelImperativeHandle = {
    collapse: vi.fn(() => {
      collapsed = true;
    }),
    expand: vi.fn(() => {
      collapsed = false;
    }),
    getSize: () => ({ asPercentage: 5, inPixels: 40 }),
    isCollapsed: () => collapsed,
    resize: vi.fn(),
  };
  let panel: ReturnType<typeof useWorkspacePanel> | undefined;

  const Harness = (): ReactElement => {
    panel = useWorkspacePanel({ storageKey: 'test-console' });
    const { api } = panel;
    return (
      <MultipleConsolePanel
        multipleConsolePanelLogic={busyLogic(busy)}
        isCollapsed={api.isCollapsed}
        isCollapsedKnown={api.isCollapsedKnown}
        toggleCollapse={api.toggleCollapsed}
      />
    );
  };

  render(<Harness />);
  return {
    handle,
    attachPanel: (): void => {
      act(() => {
        panel?.setRef(handle);
      });
      act(() => {
        panel?.onResize();
      });
    },
  };
};

describe('MultipleConsolePanel auto-open', () => {
  it('opens the collapsed console when the App starts', () => {
    const { toggleCollapse, update } = renderPanel({ isCollapsed: true });
    expect(toggleCollapse).not.toHaveBeenCalled();

    update({ isCollapsed: true, isAppStarting: true });
    expect(toggleCollapse).toHaveBeenCalledTimes(1);
  });

  it('opens the console on mount when the App is already starting', () => {
    const { handle, attachPanel } = renderWithWorkspacePanel({
      isAppStarting: true,
    });
    attachPanel();
    expect(handle.expand).toHaveBeenCalledTimes(1);
  });

  it('opens the console on mount when the App is already stopping', () => {
    const { handle, attachPanel } = renderWithWorkspacePanel({
      isAppStopping: true,
    });
    attachPanel();
    expect(handle.expand).toHaveBeenCalledTimes(1);
  });

  it('keeps the console collapsed on mount when the App is idle', () => {
    const { handle, attachPanel } = renderWithWorkspacePanel({});
    attachPanel();
    expect(handle.expand).not.toHaveBeenCalled();
  });

  it('keeps the console closed when the user closes it while the App starts', () => {
    const { toggleCollapse, update } = renderPanel({ isCollapsed: true });
    update({ isCollapsed: true, isAppStarting: true });
    update({ isCollapsed: false, isAppStarting: true });
    toggleCollapse.mockClear();

    update({ isCollapsed: true, isAppStarting: true });
    expect(toggleCollapse).not.toHaveBeenCalled();
  });

  it('keeps the console closed when the user closes it while the App stops', () => {
    const { toggleCollapse, update } = renderPanel({ isCollapsed: false });
    update({ isCollapsed: false, isAppStopping: true });
    toggleCollapse.mockClear();

    update({ isCollapsed: true, isAppStopping: true });
    expect(toggleCollapse).not.toHaveBeenCalled();
  });

  it('keeps the console closed when an App swap goes from stop to start', () => {
    const { toggleCollapse, update } = renderPanel({ isCollapsed: true });
    update({ isCollapsed: true, isAppStopping: true });
    update({ isCollapsed: false, isAppStopping: true });
    update({ isCollapsed: true, isAppStopping: true });
    toggleCollapse.mockClear();

    update({ isCollapsed: true, isAppStarting: true });
    expect(toggleCollapse).not.toHaveBeenCalled();
  });

  it('opens the console again on the next stop after the App was idle', () => {
    const { toggleCollapse, update } = renderPanel({ isCollapsed: true });
    update({ isCollapsed: true, isAppStarting: true });
    update({ isCollapsed: true });
    toggleCollapse.mockClear();

    update({ isCollapsed: true, isAppStopping: true });
    expect(toggleCollapse).toHaveBeenCalledTimes(1);
  });
});
