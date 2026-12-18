import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import DefaultContextMenu from './DefaultContextMenu';
import { EditorContextMenuSection } from './editorComponents.type';

vi.stubGlobal(
  'ResizeObserver',
  class {
    observe = (): void => undefined;
    unobserve = (): void => undefined;
    disconnect = (): void => undefined;
  },
);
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

const sections: EditorContextMenuSection[] = [
  {
    id: 'Clipboard',
    items: [
      { id: 'Copy', label: 'Copy', shortcut: 'Ctrl+C' },
      { id: 'Paste', label: 'Paste', shortcut: 'Ctrl+V', isDisabled: true },
    ],
  },
  { id: 'Search', items: [{ id: 'Find', label: 'Find', shortcut: 'Ctrl+F' }] },
];

const renderMenu = (onAction = vi.fn(), onOpenChange = vi.fn()): void => {
  render(
    <DefaultContextMenu
      label="Editor actions"
      sections={sections}
      onAction={onAction}
      onOpenChange={onOpenChange}
    >
      <div data-testid="editor" contentEditable suppressContentEditableWarning>
        code
      </div>
    </DefaultContextMenu>,
  );
};

const openMenu = (): void => {
  fireEvent.contextMenu(screen.getByTestId('editor'), {
    clientX: 10,
    clientY: 10,
  });
};

describe('DefaultContextMenu', () => {
  it('opens on right-click with the sections, shortcuts and disabled items', () => {
    const onOpenChange = vi.fn();
    renderMenu(vi.fn(), onOpenChange);

    openMenu();

    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(screen.getByRole('menu', { name: 'Editor actions' })).toBeVisible();
    expect(screen.getByRole('menuitem', { name: /Copy/ })).toHaveTextContent(
      'Ctrl+C',
    );
    expect(screen.getByRole('menuitem', { name: /Paste/ })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    expect(screen.getAllByRole('separator')).toHaveLength(1);
  });

  it('runs the picked action and closes', async () => {
    const onAction = vi.fn();
    renderMenu(onAction);
    openMenu();

    await userEvent.click(screen.getByRole('menuitem', { name: /Find/ }));

    expect(onAction).toHaveBeenCalledWith('Find');
    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
  });

  it('closes on Escape', async () => {
    renderMenu();
    openMenu();

    await userEvent.keyboard('{Escape}');

    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
  });

  it('leaves typing in the editor alone', () => {
    renderMenu();
    const editor = screen.getByTestId('editor');

    expect(fireEvent.keyDown(editor, { key: ' ' })).toBe(true);
    expect(fireEvent.keyDown(editor, { key: 'Enter' })).toBe(true);
    expect(fireEvent.mouseDown(editor, { button: 0 })).toBe(true);
  });
});
