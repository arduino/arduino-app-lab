import { Bin, Pencil } from '@cloud-editor-mono/images/assets/icons';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import {
  Menu,
  MenuHeader,
  MenuItem,
  MenuProps,
  MenuSection,
  MenuSeparator,
} from './Menu';

const renderActions = (props: Partial<MenuProps<object>> = {}): void => {
  render(
    <Menu aria-label="Actions" {...props}>
      <MenuItem id="rename" icon={Pencil} shortcut="⌘R">
        Rename
      </MenuItem>
      <MenuItem id="duplicate" description="Copy the app">
        Duplicate
      </MenuItem>
      <MenuItem id="export" isDisabled>
        Export
      </MenuItem>
      <MenuSeparator />
      <MenuItem id="delete" icon={Bin} isDestructive>
        Delete
      </MenuItem>
    </Menu>,
  );
};

const item = (name: string): HTMLElement =>
  screen.getByRole('menuitem', { name });

describe('Menu', () => {
  it('renders items with their label, description and shortcut', () => {
    renderActions();

    expect(screen.getAllByRole('menuitem')).toHaveLength(4);
    expect(item('Duplicate')).toHaveAccessibleDescription('Copy the app');
    expect(item('Rename').querySelector('kbd')).toHaveTextContent('⌘R');
    expect(screen.getByRole('separator')).toBeInTheDocument();
  });

  it('calls onAction with the item id on press and on Enter', async () => {
    const onAction = vi.fn();
    renderActions({ onAction });

    await userEvent.click(item('Rename'));
    expect(onAction.mock.lastCall?.[0]).toBe('rename');

    item('Duplicate').focus();
    await userEvent.keyboard('{Enter}');
    expect(onAction.mock.lastCall?.[0]).toBe('duplicate');
  });

  it('skips disabled items with the arrow keys', async () => {
    renderActions();
    item('Duplicate').focus();

    await userEvent.keyboard('{ArrowDown}');

    expect(item('Delete')).toHaveFocus();
    expect(item('Export')).toHaveAttribute('aria-disabled', 'true');
  });

  it('moves focus by typing the start of a label', async () => {
    renderActions();
    item('Rename').focus();

    await userEvent.keyboard('d');

    expect(item('Duplicate')).toHaveFocus();
  });

  it('marks the selected item and shows a checkmark', () => {
    render(
      <Menu aria-label="Board" selectionMode="single" selectedKeys={['uno']}>
        <MenuItem id="uno">UNO Q</MenuItem>
        <MenuItem id="nano">Nano</MenuItem>
      </Menu>,
    );

    const uno = screen.getByRole('menuitemradio', { name: 'UNO Q' });
    const nano = screen.getByRole('menuitemradio', { name: 'Nano' });
    expect(uno).toHaveAttribute('aria-checked', 'true');
    expect(uno.querySelector('svg')).not.toBeNull();
    expect(nano).toHaveAttribute('aria-checked', 'false');
    expect(nano.querySelector('svg')).toBeNull();
  });

  it('hides the checkmark when selectionIndicator is none', () => {
    render(
      <Menu aria-label="Board" selectionMode="single" selectedKeys={['uno']}>
        <MenuItem id="uno" selectionIndicator="none">
          UNO Q
        </MenuItem>
      </Menu>,
    );

    const uno = screen.getByRole('menuitemradio', { name: 'UNO Q' });
    expect(uno).toHaveAttribute('aria-checked', 'true');
    expect(uno.querySelector('svg')).toBeNull();
  });

  it('passes the item state to a render function', () => {
    render(
      <Menu
        aria-label="Settings"
        selectionMode="multiple"
        selectedKeys={['startup']}
      >
        <MenuItem id="startup" textValue="Run at startup">
          {({ isSelected }): string =>
            `Run at startup: ${isSelected ? 'on' : 'off'}`
          }
        </MenuItem>
      </Menu>,
    );

    expect(
      screen.getByRole('menuitemcheckbox', { name: 'Run at startup: on' }),
    ).toBeInTheDocument();
  });

  it('renders trailing content outside the label', () => {
    render(
      <Menu aria-label="Boards">
        <MenuItem id="uno" trailing={<span>Connected</span>}>
          UNO Q
        </MenuItem>
      </Menu>,
    );

    expect(item('UNO Q')).toHaveTextContent('UNO QConnected');
  });

  it('labels a section by its header', () => {
    render(
      <Menu aria-label="Add">
        <MenuSection>
          <MenuHeader>Files</MenuHeader>
          <MenuItem id="file">Create file</MenuItem>
        </MenuSection>
      </Menu>,
    );

    expect(screen.getByRole('group', { name: 'Files' })).toContainElement(
      item('Create file'),
    );
  });
});
