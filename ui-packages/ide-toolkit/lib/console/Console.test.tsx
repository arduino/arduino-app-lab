import '@cloud-editor-mono/dev-config/jsdom-stubs';

import { EditorSelection } from '@codemirror/state';
import { EditorView } from '@codemirror/view';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { IntlProvider } from 'react-intl';
import { afterEach, describe, expect, it, vi } from 'vitest';

import Console from './Console';
import { ConsoleProps, ConsoleView } from './Console.type';
import { useConsoleView, UseConsoleViewOptions } from './hooks/useConsoleView';

const CODE_MIRROR_PARAMS = { lineSeparator: '\n', wrapLines: false };

let view: ConsoleView;

type HarnessProps = Partial<UseConsoleViewOptions> &
  Pick<ConsoleProps, 'clipboard' | 'overlay'>;

const Harness = ({
  clipboard,
  overlay,
  ...options
}: HarnessProps): React.ReactElement => {
  view = useConsoleView({
    codeMirrorParams: CODE_MIRROR_PARAMS,
    searchEnabled: true,
    ...options,
  });
  return <Console view={view} clipboard={clipboard} overlay={overlay} />;
};

// The second render gives the context menu the view that the first render created.
const renderConsole = (props: HarnessProps = {}): void => {
  const element = (): React.ReactElement => (
    <IntlProvider locale="en">
      <Harness {...props} />
    </IntlProvider>
  );
  render(element()).rerender(element());
};

const editorView = (): EditorView => {
  const dom = document.querySelector<HTMLElement>('.cm-editor');
  const found = dom && EditorView.findFromDOM(dom);
  if (!found) throw new Error('The Console rendered no CodeMirror view');
  return found;
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe('Console', () => {
  it('shows appended content and empties on reset', () => {
    renderConsole();

    act(() => view.appendContent('one\ntwo\n'));
    expect(editorView().state.doc.toString()).toBe('one\ntwo\n');

    act(() => view.resetContent());
    expect(editorView().state.doc.toString()).toBe('');
  });

  it('is read-only', () => {
    renderConsole();

    expect(editorView().state.readOnly).toBe(true);
  });

  it('renders the overlay the host passes', () => {
    renderConsole({ overlay: <span>Waiting for data</span> });

    expect(screen.getByText('Waiting for data')).toBeInTheDocument();
  });

  it('reports timestamps as active after toggling them', () => {
    const onTimestampsChanged = vi.fn();
    renderConsole({ onTimestampsChanged });

    act(() => view.toggleTimestamps());

    expect(onTimestampsChanged).toHaveBeenLastCalledWith(true);
    expect(view.timestampsActive).toBe(true);
  });

  it('copies the selection through the injected clipboard', async () => {
    const clipboard = { writeText: vi.fn().mockResolvedValue(undefined) };
    renderConsole({ clipboard });
    act(() => view.appendContent('first line\nsecond line\n'));
    act(() => {
      editorView().dispatch({ selection: EditorSelection.range(0, 10) });
    });

    fireEvent.contextMenu(editorView().dom);
    const copy = await screen.findByRole('menuitem', { name: /Copy/ });
    await act(async () => {
      fireEvent.click(copy);
    });

    expect(clipboard.writeText).toHaveBeenCalledWith('first line');
  });

  it('keeps the new-data button out of the context menu trigger', () => {
    const scrollToBottom = vi.fn();
    const stubView = {
      rootRef: createRef<HTMLDivElement>(),
      lastLineIsVisible: false,
      scrollToBottom,
      viewInstance: null,
    } as unknown as ConsoleView;
    render(
      <IntlProvider locale="en">
        <Console view={stubView} />
      </IntlProvider>,
    );
    const button = screen.getByRole('button', { name: /new data/i });

    fireEvent.click(button);

    expect(scrollToBottom).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('menu')).toBeNull();
    const triggerId = button.parentElement?.closest('[id]')?.id;
    expect(triggerId).toBeTruthy();
    expect(document.querySelectorAll(`[id="${triggerId}"]`)).toHaveLength(1);
  });

  it('downloads the log under the file name the host chooses', () => {
    URL.createObjectURL = vi.fn(() => 'blob:console');
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => undefined);
    renderConsole({ exportFileName: 'board_log.csv' });

    act(() => view.exportFile());

    const anchor = click.mock.contexts[0] as HTMLAnchorElement;
    expect(anchor.getAttribute('download')).toBe('board_log.csv');
  });
});
