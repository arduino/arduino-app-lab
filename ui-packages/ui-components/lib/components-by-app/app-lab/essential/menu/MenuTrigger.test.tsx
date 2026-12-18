import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Pressable } from 'react-aria-components';
import { describe, expect, it, vi } from 'vitest';

import { ContextMenuArea } from './ContextMenuArea';
import { Menu, MenuItem } from './Menu';
import { MenuButton } from './MenuButton';
import { MenuTrigger } from './MenuTrigger';

const renderMenu = (onAction = vi.fn()): void => {
  render(
    <MenuTrigger>
      <MenuButton label="App options" />
      <Menu onAction={onAction}>
        <MenuItem id="rename">Rename</MenuItem>
        <MenuItem id="delete">Delete</MenuItem>
      </Menu>
    </MenuTrigger>,
  );
};

const trigger = (): HTMLElement =>
  screen.getByRole('button', { name: 'App options', hidden: true });

describe('MenuTrigger with MenuButton', () => {
  it('opens the menu on press and labels it by the trigger', async () => {
    renderMenu();
    expect(trigger()).toHaveAttribute('aria-haspopup', 'true');
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');

    await userEvent.click(trigger());

    expect(screen.getByRole('menu', { name: 'App options' })).toBeVisible();
    expect(trigger()).toHaveAttribute('aria-expanded', 'true');
  });

  it('opens with Enter and focuses the first item', async () => {
    renderMenu();
    trigger().focus();

    await userEvent.keyboard('{Enter}');

    expect(screen.getByRole('menuitem', { name: 'Rename' })).toHaveFocus();
  });

  it('runs the action, closes, and returns focus to the trigger', async () => {
    const onAction = vi.fn();
    renderMenu(onAction);
    trigger().focus();
    await userEvent.keyboard('{Enter}');

    await userEvent.keyboard('{ArrowDown}{Enter}');

    expect(onAction.mock.lastCall?.[0]).toBe('delete');
    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
    await waitFor(() => expect(trigger()).toHaveFocus());
  });

  it('disables the press handling of a disabled button', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    render(
      <MenuTrigger>
        <MenuButton label="App options" disabled />
        <Menu>
          <MenuItem id="rename">Rename</MenuItem>
        </Menu>
      </MenuTrigger>,
    );

    expect(warn).not.toHaveBeenCalledWith(
      expect.stringContaining('must be focusable'),
    );
    warn.mockRestore();
  });

  it('closes on Escape', async () => {
    renderMenu();
    await userEvent.click(trigger());

    await userEvent.keyboard('{Escape}');

    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
  });
});

describe('MenuTrigger with trigger="contextMenu"', () => {
  const renderNested = (): void => {
    render(
      <MenuTrigger trigger="contextMenu">
        <ContextMenuArea aria-label="List">
          <MenuTrigger trigger="contextMenu">
            <Pressable>
              <div role="button" tabIndex={0}>
                Row
              </div>
            </Pressable>
            <Menu>
              <MenuItem id="rename">Rename</MenuItem>
            </Menu>
          </MenuTrigger>
        </ContextMenuArea>
        <Menu>
          <MenuItem id="create">Create file</MenuItem>
        </Menu>
      </MenuTrigger>,
    );
  };

  it('opens on right-click and keeps the trigger free of popup attributes', () => {
    renderNested();
    const row = screen.getByRole('button', { name: 'Row' });

    fireEvent.contextMenu(row);

    expect(screen.getByRole('menuitem', { name: 'Rename' })).toBeVisible();
    expect(row).not.toHaveAttribute('aria-haspopup');
  });

  it('opens only the innermost menu', () => {
    renderNested();

    fireEvent.contextMenu(screen.getByRole('button', { name: 'Row' }));

    expect(screen.getByRole('menuitem', { name: 'Rename' })).toBeVisible();
    expect(
      screen.queryByRole('menuitem', { name: 'Create file', hidden: true }),
    ).toBeNull();
  });

  it('opens the area menu outside the inner trigger, labelled by the area', () => {
    renderNested();

    fireEvent.contextMenu(screen.getByLabelText('List'));

    expect(screen.getByRole('menu', { name: 'List' })).toBeVisible();
    expect(screen.getByRole('menuitem', { name: 'Create file' })).toBeVisible();
  });

  it('does not open a context menu from inside an open menu', async () => {
    render(
      <MenuTrigger trigger="contextMenu">
        <Pressable>
          <div role="button" tabIndex={0}>
            Card
            <MenuTrigger>
              <MenuButton label="Card options" />
              <Menu>
                <MenuItem id="rename">Rename</MenuItem>
              </Menu>
            </MenuTrigger>
          </div>
        </Pressable>
        <Menu>
          <MenuItem id="delete">Delete</MenuItem>
        </Menu>
      </MenuTrigger>,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Card options' }));
    fireEvent.contextMenu(screen.getByRole('menuitem', { name: 'Rename' }));

    expect(screen.getAllByRole('menu', { hidden: true })).toHaveLength(1);
  });
});

describe('MenuTrigger footer', () => {
  it('renders the footer in the popover, after the menu', async () => {
    render(
      <MenuTrigger footer={<p>Footer note</p>}>
        <MenuButton label="App options" />
        <Menu>
          <MenuItem id="rename">Rename</MenuItem>
        </Menu>
      </MenuTrigger>,
    );

    expect(screen.queryByText('Footer note')).toBeNull();
    await userEvent.click(trigger());

    const menu = screen.getByRole('menu');
    const footer = screen.getByText('Footer note');
    expect(menu.parentElement).toBe(footer.parentElement);
    expect(menu.compareDocumentPosition(footer)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
  });
});
