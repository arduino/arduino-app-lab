import { render, screen } from '@testing-library/react';
import { IntlProvider } from 'react-intl';
import { describe, expect, it, vi } from 'vitest';

import {
  EditorComponentsProvider,
  EditorContextMenuProps,
} from '../editor-components';
import CodeEditor from './CodeEditor';
import { CodeEditorLogic } from './codeEditor.type';

vi.mock('./CodeEditorElement', () => ({
  default: (): React.ReactElement => <div data-testid="code-mirror" />,
}));

const contextMenuProps = vi.hoisted(() => ({
  current: undefined as EditorContextMenuProps | undefined,
}));

const ContextMenu = (props: EditorContextMenuProps): React.ReactElement => {
  contextMenuProps.current = props;
  return <div data-testid="injected-menu">{props.children}</div>;
};

const components = { ContextMenu };

const logic = (readOnly = false): CodeEditorLogic =>
  (() => ({
    getCode: () => 'void setup() {}',
    getCodeInstanceId: () => 'sketch.ino',
    getCodeExt: () => 'ino',
    readOnly,
  })) as unknown as CodeEditorLogic;

const renderEditor = (readOnly?: boolean): void => {
  render(
    <IntlProvider locale="en">
      <EditorComponentsProvider components={components}>
        <CodeEditor
          codeEditorLogic={logic(readOnly)}
          getKeywords={(): undefined => undefined}
        />
      </EditorComponentsProvider>
    </IntlProvider>,
  );
};

describe('CodeEditor context menu', () => {
  it('wraps the editor in the injected menu with the editor sections', () => {
    renderEditor();

    expect(screen.getByTestId('injected-menu')).toContainElement(
      screen.getByTestId('code-mirror'),
    );
    const props = contextMenuProps.current;
    expect(props?.label).toBe('Editor actions');
    expect(props?.sections.map((section) => section.id)).toEqual([
      'Clipboard',
      'History',
      'Editing',
      'Search',
    ]);
    expect(props?.sections[0].items.map((item) => item.label)).toEqual([
      'Copy',
      'Cut',
      'Paste',
    ]);
  });

  it('disables the editing items on a read-only file', () => {
    renderEditor(true);

    const clipboard = contextMenuProps.current?.sections[0].items;
    expect(clipboard?.find((item) => item.id === 'Cut')?.isDisabled).toBe(true);
    expect(clipboard?.find((item) => item.id === 'Copy')?.isDisabled).toBe(
      false,
    );
  });
});
