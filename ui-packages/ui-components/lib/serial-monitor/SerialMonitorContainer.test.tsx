import '@cloud-editor-mono/dev-config/jsdom-stubs';

import { searchPanelOpen } from '@codemirror/search';
import { EditorSelection } from '@codemirror/state';
import { EditorView } from '@codemirror/view';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { useEffect } from 'react';
import { IntlProvider } from 'react-intl';
import { Subject } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  ContentUpdateLogic,
  SerialMonitorLogic,
  SerialMonitorLogicResult,
  SerialMonitorProps,
  SerialMonitorStatus,
} from './SerialMonitor.type';
import SerialMonitor from './SerialMonitorContainer';

type LogMessage = { value: string; isSentByUser?: boolean };

type Handlers = Pick<
  SerialMonitorLogicResult,
  'onPlayPause' | 'onMessageSend' | 'clearMessages' | 'onBaudRateSelected'
>;

const makeLogic = (
  handlers: Handlers,
  overrides: Partial<SerialMonitorLogicResult> = {},
): SerialMonitorLogic =>
  (<T,>(logSource$?: Subject<T>) => {
    const useContentUpdate: ContentUpdateLogic = (
      receiveContentUpdate,
      receiveContentReset,
      resetSource,
    ) => {
      useEffect(() => {
        const s = logSource$?.subscribe((message) => {
          const { value, isSentByUser } = message as unknown as LogMessage;
          receiveContentUpdate(value, isSentByUser ?? false);
        });
        return () => s?.unsubscribe();
      }, [receiveContentUpdate]);

      useEffect(() => {
        const s = resetSource?.subscribe(receiveContentReset);
        return () => s?.unsubscribe();
      }, [receiveContentReset, resetSource]);
    };

    return {
      deviceName: 'Arduino UNO R4 WiFi',
      portName: '/dev/ttyACM0',
      contentUpdateLogic: useContentUpdate,
      baudRates: [9600, 115200],
      selectedBaudRate: 9600,
      status: SerialMonitorStatus.Active,
      disabled: false,
      ...handlers,
      ...overrides,
    };
  }) as SerialMonitorLogic;

const PLACEHOLDER = 'Message';

let handlers: Handlers;
let logSource: Subject<LogMessage>;
let resetSource: Subject<void>;

const monitor = (
  logic: SerialMonitorLogic,
  props: Partial<SerialMonitorProps<LogMessage>>,
): React.ReactElement => (
  <IntlProvider locale="en">
    <SerialMonitor<LogMessage>
      serialMonitorLogic={logic}
      logSource={logSource}
      resetSource={resetSource}
      sendMessagePlaceholder={PLACEHOLDER}
      {...props}
    />
  </IntlProvider>
);

// rerenderSame renders again with the same logic. The search and the context menu read the
// CodeMirror view from the render after the one that created it.
const renderMonitor = (
  overrides: Partial<SerialMonitorLogicResult> = {},
  props: Partial<SerialMonitorProps<LogMessage>> = {},
): ReturnType<typeof render> & { rerenderSame: () => void } => {
  const logic = makeLogic(handlers, overrides);
  const result = render(monitor(logic, props));
  return {
    ...result,
    rerenderSame: () => result.rerender(monitor(logic, props)),
  };
};

const getView = (): EditorView => {
  const dom = document.querySelector<HTMLElement>('.cm-editor');
  const view = dom && EditorView.findFromDOM(dom);
  if (!view) throw new Error('The serial monitor rendered no CodeMirror view');
  return view;
};

const logText = (): string => getView().state.doc.toString();

const push = (value: string, isSentByUser?: boolean): void => {
  act(() => {
    logSource.next({ value, isSentByUser });
  });
};

beforeEach(() => {
  handlers = {
    onPlayPause: vi.fn(),
    onMessageSend: vi.fn(),
    clearMessages: vi.fn(),
    onBaudRateSelected: vi.fn(),
  };
  logSource = new Subject();
  resetSource = new Subject();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('SerialMonitor', () => {
  describe('log content', () => {
    it('shows the content that arrives through contentUpdateLogic', () => {
      renderMonitor();

      push('hello\n');
      push('world\n');

      expect(logText()).toBe('hello\nworld\n');
    });

    it('empties the log when resetSource emits', () => {
      renderMonitor();
      push('hello\n');

      act(() => {
        resetSource.next();
      });

      expect(logText()).toBe('');
    });

    it('removes ANSI escape codes from incoming content', () => {
      renderMonitor();

      push('\u001b[31mred\u001b[0m\n');

      expect(logText()).toBe('red\n');
    });

    it('keeps content sent by the user as it is', () => {
      renderMonitor();

      push('AT+RST\n', true);

      expect(logText()).toBe('AT+RST\n');
    });
  });

  describe('toolbar', () => {
    it('shows Pause while active and calls onPlayPause when pressed', () => {
      renderMonitor();

      fireEvent.click(screen.getByRole('button', { name: 'Pause' }));

      expect(handlers.onPlayPause).toHaveBeenCalledTimes(1);
    });

    it('shows Run while paused', () => {
      renderMonitor({ status: SerialMonitorStatus.Paused });

      expect(screen.getByRole('button', { name: 'Run' })).toBeInTheDocument();
    });

    it('calls clearMessages when Clear log is pressed', () => {
      renderMonitor();

      fireEvent.click(screen.getByRole('button', { name: 'Clear log' }));

      expect(handlers.clearMessages).toHaveBeenCalledTimes(1);
    });

    it('toggles timestamps and reports the change', () => {
      const onTimestampsChanged = vi.fn();
      renderMonitor({}, { onTimestampsChanged });

      fireEvent.click(screen.getByRole('button', { name: 'Show Timestamp' }));

      expect(
        screen.getByRole('button', { name: 'Hide Timestamp' }),
      ).toBeInTheDocument();
      expect(onTimestampsChanged).toHaveBeenLastCalledWith(true);
    });

    it('opens the search panel while paused', () => {
      renderMonitor({ status: SerialMonitorStatus.Paused }).rerenderSame();

      fireEvent.click(screen.getByRole('button', { name: 'Search log' }));

      expect(searchPanelOpen(getView().state)).toBe(true);
    });

    it('keeps the search panel closed while active', () => {
      renderMonitor({ status: SerialMonitorStatus.Active }).rerenderSame();

      fireEvent.click(screen.getByRole('button', { name: 'Search log' }));

      expect(searchPanelOpen(getView().state)).toBe(false);
    });

    it('is not rendered when hasToolbar is false', () => {
      renderMonitor({}, { hasToolbar: false });

      expect(screen.queryByRole('button', { name: 'Pause' })).toBeNull();
      expect(screen.queryByRole('button', { name: 'Clear log' })).toBeNull();
    });
  });

  describe('actions', () => {
    const input = (): HTMLElement => screen.getByPlaceholderText(PLACEHOLDER);

    const typeMessage = (text: string): void => {
      fireEvent.change(input(), { target: { value: text } });
    };

    it('sends the typed message with a new line, the default line ending', () => {
      renderMonitor();

      typeMessage('ping');
      fireEvent.click(screen.getByRole('button', { name: 'Send' }));

      expect(handlers.onMessageSend).toHaveBeenCalledWith('ping\n');
      expect(input()).toHaveValue('');
    });

    it('sends on Enter', () => {
      renderMonitor();

      typeMessage('ping');
      fireEvent.keyUp(input(), { key: 'Enter' });

      expect(handlers.onMessageSend).toHaveBeenCalledWith('ping\n');
    });

    it('are not rendered when hasActions is false', () => {
      renderMonitor({}, { hasActions: false });

      expect(screen.queryByRole('button', { name: 'Send' })).toBeNull();
      expect(screen.queryByPlaceholderText(PLACEHOLDER)).toBeNull();
    });
  });

  describe('baud rate', () => {
    it('calls onBaudRateSelected with the chosen rate', async () => {
      renderMonitor();

      fireEvent.click(screen.getByRole('button', { name: /9600 baud/ }));
      const option = await screen.findByRole('menuitem', { name: '115200' });
      fireEvent.click(option);

      expect(handlers.onBaudRateSelected).toHaveBeenCalledWith(115200);
    });
  });

  describe('search', () => {
    it('counts only the lines sent by the user with the Sent by me filter', () => {
      renderMonitor({ status: SerialMonitorStatus.Paused }).rerenderSame();
      push('ping from board\n');
      push('ping\n', true);
      push('pong\n');

      fireEvent.click(screen.getByRole('button', { name: 'Search log' }));
      const searchInput = screen.getByPlaceholderText('Search');
      fireEvent.change(searchInput, { target: { value: 'ping' } });
      fireEvent.keyUp(searchInput);
      const total = (): string | null =>
        document.querySelector('.navigation .counter:last-of-type')
          ?.textContent ?? null;
      expect(total()).toBe('2');

      fireEvent.click(screen.getByRole('button', { name: 'Sent by me' }));

      expect(total()).toBe('1');
      const { from, to } = getView().state.selection.main;
      expect(getView().state.sliceDoc(from, to)).toBe('ping');
      expect(from).toBe('ping from board\n'.length);
    });
  });

  describe('status messages', () => {
    it('shows Connecting... while connecting', () => {
      renderMonitor({ status: SerialMonitorStatus.Connecting });

      expect(screen.getByText('Connecting...')).toBeInTheDocument();
    });

    it('shows that the serial monitor is unavailable', () => {
      renderMonitor({ status: SerialMonitorStatus.Unavailable });

      expect(
        screen.getByText('Serial monitor unavailable.'),
      ).toBeInTheDocument();
    });
  });

  describe('context menu', () => {
    const copySelection = async (
      props: Partial<SerialMonitorProps<LogMessage>> = {},
    ): Promise<void> => {
      renderMonitor({}, props).rerenderSame();
      push('first line\nsecond line\n');
      const view = getView();
      act(() => {
        view.dispatch({ selection: EditorSelection.range(0, 10) });
      });

      fireEvent.contextMenu(view.dom);
      const copy = await screen.findByRole('menuitem', { name: /Copy/ });
      await act(async () => {
        fireEvent.click(copy);
      });
    };

    it('copies the selected text through the injected clipboard', async () => {
      const clipboard = { writeText: vi.fn().mockResolvedValue(undefined) };

      await copySelection({ clipboard });

      expect(clipboard.writeText).toHaveBeenCalledWith('first line');
    });

    it('copies through navigator.clipboard when no clipboard is injected', async () => {
      const writeText = vi.fn().mockResolvedValue(undefined);
      vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } });

      await copySelection();

      expect(writeText).toHaveBeenCalledWith('first line');
    });

    it('does not reject when the browser refuses the clipboard write', async () => {
      const writeText = vi
        .fn()
        .mockRejectedValue(new DOMException('Denied', 'NotAllowedError'));
      vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } });
      const rejections: unknown[] = [];
      const onRejection = (reason: unknown): void => {
        rejections.push(reason);
      };
      process.on('unhandledRejection', onRejection);

      await copySelection();
      await new Promise((resolve) => setTimeout(resolve, 0));
      process.off('unhandledRejection', onRejection);

      expect(writeText).toHaveBeenCalledWith('first line');
      expect(rejections).toEqual([]);
    });
  });
});
