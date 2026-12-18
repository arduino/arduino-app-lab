import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import buttonStyles from '../essential/button/button.module.scss';
import iconButtonStyles from '../essential/icon-button/icon-button.module.scss';
import menuStyles from '../essential/menu/menu.module.scss';
import { appLabEditorComponents } from './appLabEditorComponents';
import AppLabEditorPanel from './AppLabEditorPanel';
import { AppLabEditorPanelLogic } from './appLabEditorPanel.type';

const editorPanelProps = vi.hoisted(() => ({ current: {} as object }));

// Only what AppLabEditorPanel takes from the barrel: importing the whole barrel
// starts a Worker, which jsdom does not have.
vi.mock(
  '@cloud-editor-mono/ui-components/lib/components-by-app/app-lab',
  () => ({
    EditorPanel: (props: object): null => {
      editorPanelProps.current = props;
      return null;
    },
    useI18n: () => ({ formatMessage: (): string => '' }),
  }),
);

const Icon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg {...props} />
);

const IconButton = appLabEditorComponents.IconButton!;

describe('appLabEditorComponents.IconButton', () => {
  it('calls onPress without arguments', () => {
    const onPress = vi.fn();
    render(<IconButton label="Split view" Icon={Icon} onPress={onPress} />);

    fireEvent.click(screen.getByRole('button', { name: 'Split view' }));

    expect(onPress).toHaveBeenCalledTimes(1);
    expect(onPress).toHaveBeenCalledWith();
  });

  it('forwards the pressed state', () => {
    render(<IconButton label="Agent" Icon={Icon} isPressed />);

    expect(screen.getByRole('button', { name: 'Agent' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('is disabled when isDisabled is set', () => {
    render(<IconButton label="Split view" Icon={Icon} isDisabled />);

    expect(screen.getByRole('button', { name: 'Split view' })).toBeDisabled();
  });

  it('renders the extra-small, tertiary, low-contrast App Lab button', () => {
    render(<IconButton label="Split view" Icon={Icon} />);

    expect(screen.getByRole('button', { name: 'Split view' })).toHaveClass(
      iconButtonStyles['x-small'],
      buttonStyles.tertiary,
      buttonStyles['low-contrast'],
    );
  });
});

describe('AppLabEditorPanel', () => {
  it('passes appLabEditorComponents to EditorPanel', () => {
    const logic = (() => ({
      openFiles: [{ fileId: 'main.py' }],
      readOnly: false,
      editorPanelLogic: vi.fn(),
      getKeywords: vi.fn(),
    })) as unknown as AppLabEditorPanelLogic;

    render(<AppLabEditorPanel appLabEditorLogic={logic} />);

    expect(editorPanelProps.current).toMatchObject({
      components: appLabEditorComponents,
    });
  });
});

const ContextMenu = appLabEditorComponents.ContextMenu!;

const renderContextMenu = (onAction = vi.fn()): void => {
  render(
    <ContextMenu
      label="Editor actions"
      sections={[
        {
          id: 'Clipboard',
          items: [
            { id: 'Copy', label: 'Copy', shortcut: 'Ctrl+C' },
            { id: 'Paste', label: 'Paste', isDisabled: true },
          ],
        },
        { id: 'Search', items: [{ id: 'Find', label: 'Find' }] },
      ]}
      onAction={onAction}
    >
      <div data-testid="editor" contentEditable suppressContentEditableWarning>
        code
      </div>
    </ContextMenu>,
  );
};

describe('appLabEditorComponents.ContextMenu', () => {
  it('opens the editor sections as a small App Lab menu on right-click', () => {
    renderContextMenu();

    fireEvent.contextMenu(screen.getByTestId('editor'));

    const menu = screen.getByRole('menu', { name: 'Editor actions' });
    expect(menu).toHaveClass(menuStyles['menu'], menuStyles['small']);
    expect(screen.getByRole('menuitem', { name: /Copy/ })).toHaveTextContent(
      'Ctrl+C',
    );
    expect(screen.getByRole('menuitem', { name: 'Paste' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    expect(screen.getAllByRole('separator')).toHaveLength(1);
  });

  it('runs the picked action and closes', async () => {
    const onAction = vi.fn();
    renderContextMenu(onAction);
    fireEvent.contextMenu(screen.getByTestId('editor'));

    await userEvent.click(screen.getByRole('menuitem', { name: 'Find' }));

    expect(onAction).toHaveBeenCalledWith('Find');
    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
  });

  it('leaves typing in the editor alone', () => {
    renderContextMenu();
    const editor = screen.getByTestId('editor');

    expect(fireEvent.keyDown(editor, { key: ' ' })).toBe(true);
    expect(fireEvent.keyDown(editor, { key: 'Enter' })).toBe(true);
    expect(fireEvent.mouseDown(editor, { button: 0 })).toBe(true);
  });
});
