import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Menu, MenuItem, MenuTrigger, Popover } from 'react-aria-components';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { EditorContextMenuArea } from './EditorContextMenuArea';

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

const renderEditor = (): void => {
  render(
    <>
      <MenuTrigger trigger="contextMenu">
        <EditorContextMenuArea>
          <div
            data-testid="editor"
            contentEditable
            suppressContentEditableWarning
          >
            code
          </div>
        </EditorContextMenuArea>
        <Popover>
          <Menu aria-label="Editor actions">
            <MenuItem id="copy">Copy</MenuItem>
          </Menu>
        </Popover>
      </MenuTrigger>
      <div data-testid="outside">outside</div>
    </>,
  );
};

const pointAt = (element: Element): void => {
  document.elementsFromPoint = (): Element[] => [element];
  document.elementFromPoint = (): Element => element;
};

const openMenu = (): void => {
  fireEvent.contextMenu(screen.getByTestId('editor'), {
    clientX: 10,
    clientY: 10,
  });
};

afterEach(() => {
  delete (document as Partial<Document>).elementsFromPoint;
  delete (document as Partial<Document>).elementFromPoint;
});

describe('EditorContextMenuArea', () => {
  it('leaves typing in the editor alone', () => {
    renderEditor();
    const editor = screen.getByTestId('editor');

    expect(fireEvent.keyDown(editor, { key: ' ' })).toBe(true);
    expect(fireEvent.keyDown(editor, { key: 'Enter' })).toBe(true);
    expect(fireEvent.mouseDown(editor, { button: 0 })).toBe(true);
  });

  it('opens the menu again at a second right-click in the editor', async () => {
    renderEditor();
    openMenu();
    const editor = screen.getByTestId('editor');
    pointAt(editor);
    const opened = vi.fn();
    editor.addEventListener('contextmenu', opened);

    const shown = fireEvent.contextMenu(document.body, {
      clientX: 80,
      clientY: 40,
    });

    expect(shown).toBe(false);
    await waitFor(() => expect(opened).toHaveBeenCalledTimes(1));
    expect(opened.mock.calls[0][0]).toMatchObject({ clientX: 80, clientY: 40 });
    await waitFor(() => expect(screen.getByRole('menu')).toBeVisible());
  });

  it('leaves a right-click outside the editor to the browser', () => {
    renderEditor();
    openMenu();
    pointAt(screen.getByTestId('outside'));

    const shown = fireEvent.contextMenu(document.body, {
      clientX: 80,
      clientY: 400,
    });

    expect(shown).toBe(true);
  });

  it('keeps the menu on a right-click on the menu', () => {
    renderEditor();
    openMenu();
    const item = screen.getByRole('menuitem', { name: 'Copy' });
    pointAt(item);

    const shown = fireEvent.contextMenu(item);

    expect(shown).toBe(false);
    expect(screen.getByRole('menu')).toBeVisible();
  });
});
