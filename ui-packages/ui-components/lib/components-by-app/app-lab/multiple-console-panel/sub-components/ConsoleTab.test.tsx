import '@cloud-editor-mono/dev-config/jsdom-stubs';

import { EditorView } from '@codemirror/view';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { useEffect } from 'react';
import { IntlProvider } from 'react-intl';
import { BehaviorSubject, Subject } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';

import menuStyles from '../../essential/menu/menu.module.scss';
import panelStyles from '../multiple-console-panel.module.scss';
import {
  ConsoleContentUpdateLogic,
  ConsoleLogValue,
  ConsoleSource,
  ConsoleTabLogic,
} from '../multipleConsolePanel.type';
import ConsoleTab from './ConsoleTab';

const PLACEHOLDER = 'Send a message to the board';

const makeSource = (): ConsoleSource => ({
  id: 'source-1',
  subject: new BehaviorSubject<ConsoleLogValue>({
    value: '',
    meta: { id: 'serial-monitor' },
  }),
  resetSubject: new Subject<void>(),
});

const makeLogic = (onMessageSend = vi.fn()): ConsoleTabLogic => {
  return (source) => {
    const useContentUpdate: ConsoleContentUpdateLogic = (
      appendContent,
      resetContent,
    ) => {
      useEffect(() => {
        const s = source.subject.subscribe((message) =>
          appendContent(message.value, message.meta?.isSentByUser ?? false),
        );
        return () => s.unsubscribe();
      }, [appendContent]);

      useEffect(() => {
        const s = source.resetSubject?.subscribe(resetContent);
        return () => s?.unsubscribe();
      }, [resetContent]);
    };
    return { contentUpdateLogic: useContentUpdate, onMessageSend };
  };
};

const renderTab = (
  source: ConsoleSource,
  logic: ConsoleTabLogic,
  hasSendRow: boolean,
): void => {
  render(
    <IntlProvider locale="en">
      <ConsoleTab
        source={source}
        consoleTabLogic={logic}
        isActive
        hasSendRow={hasSendRow}
        placeholder={PLACEHOLDER}
        clipboard={{ writeText: vi.fn().mockResolvedValue(undefined) }}
        useWebWorker={false}
        autoScrollEnabled
        onAutoScrollChanged={vi.fn()}
        timestampsActive={false}
        onTimestampsChanged={vi.fn()}
      />
    </IntlProvider>,
  );
};

const logText = (): string => {
  const dom = document.querySelector<HTMLElement>('.cm-editor');
  const view = dom && EditorView.findFromDOM(dom);
  if (!view) throw new Error('The tab rendered no Console');
  return view.state.doc.toString();
};

describe('ConsoleTab', () => {
  it('shows what the source emits and clears on reset', () => {
    const source = makeSource();
    renderTab(source, makeLogic(), false);

    act(() => source.subject.next({ value: 'booting\n' }));
    expect(logText()).toBe('booting\n');

    act(() => source.resetSubject?.next());
    expect(logText()).toBe('');
  });

  it('has no send row unless asked', () => {
    renderTab(makeSource(), makeLogic(), false);

    expect(screen.queryByPlaceholderText(PLACEHOLDER)).toBeNull();
  });

  it('sends through the logic with the default line ending', () => {
    const onMessageSend = vi.fn();
    renderTab(makeSource(), makeLogic(onMessageSend), true);

    fireEvent.change(screen.getByPlaceholderText(PLACEHOLDER), {
      target: { value: 'ping' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));

    expect(onMessageSend).toHaveBeenCalledWith('ping\n');
  });

  it('opens the App Lab context menu on right-click', async () => {
    renderTab(makeSource(), makeLogic(), false);

    fireEvent.contextMenu(
      document.querySelector<HTMLElement>('.cm-editor') as HTMLElement,
    );

    const menu = await screen.findByRole('menu', { name: 'Console actions' });
    expect(menu).toHaveClass(menuStyles['menu'], menuStyles['small']);
    expect(
      screen.getAllByRole('menuitem').map((item) => item.textContent),
    ).toEqual([
      expect.stringContaining('Copy'),
      expect.stringContaining('Select All'),
    ]);
  });

  it('sizes the log container that the context menu wraps', () => {
    renderTab(makeSource(), makeLogic(), false);

    const logContainer = document.getElementById('code-mirror-wrapper')
      ?.parentElement as HTMLElement;
    expect(logContainer).toHaveClass(
      panelStyles['serial-monitor-contents-trigger'],
    );
  });

  it('offers no baud rate choice', () => {
    renderTab(makeSource(), makeLogic(), true);

    expect(screen.queryByText(/baud/)).toBeNull();
  });
});
