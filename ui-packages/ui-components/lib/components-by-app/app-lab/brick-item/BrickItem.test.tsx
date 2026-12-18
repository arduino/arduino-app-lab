import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { IntlProvider } from 'react-intl';
import { describe, expect, it, vi } from 'vitest';

import styles from './brick-item.module.scss';
import BrickItem from './BrickItem';
import { BrickItemProps } from './BrickItem.type';

const brick = { id: 'arduino:camera', name: 'Camera' };

const renderItem = (props: Partial<BrickItemProps> = {}): void => {
  render(
    <IntlProvider locale="en">
      <BrickItem brick={brick} {...props} />
    </IntlProvider>,
  );
};

const row = (): HTMLElement =>
  screen.getByRole('button', { name: /Camera/, hidden: true });

describe('BrickItem', () => {
  it('renames and removes the brick from its context menu', async () => {
    const onRename = vi.fn();
    const onDelete = vi.fn();
    renderItem({ onRename, onDelete });

    fireEvent.contextMenu(row());
    expect(
      within(screen.getByRole('menu'))
        .getAllByRole('menuitem')
        .map((item) => item.textContent),
    ).toEqual(['Rename', 'Remove']);

    await userEvent.click(screen.getByRole('menuitem', { name: 'Rename' }));
    fireEvent.contextMenu(row());
    await userEvent.click(screen.getByRole('menuitem', { name: 'Remove' }));

    expect(onRename).toHaveBeenCalledOnce();
    expect(onDelete).toHaveBeenCalledOnce();
  });

  it('marks the row as open while its context menu is open', async () => {
    renderItem({ onDelete: vi.fn() });

    fireEvent.contextMenu(row());
    expect(row()).toHaveAttribute('data-open', 'true');

    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).toBeNull();
    expect(row()).not.toHaveAttribute('data-open');
  });

  it('does not mark the row as open while it is pressed', async () => {
    renderItem({ onDelete: vi.fn() });

    await userEvent.pointer({ keys: '[MouseLeft>]', target: row() });
    expect(row()).not.toHaveAttribute('data-open');
    await userEvent.pointer({ keys: '[/MouseLeft]', target: row() });
  });

  it('offers only remove when the brick cannot be renamed', () => {
    renderItem({ onDelete: vi.fn() });

    fireEvent.contextMenu(row());

    expect(screen.queryByRole('menuitem', { name: 'Rename' })).toBeNull();
    expect(screen.getByRole('menuitem', { name: 'Remove' })).toBeVisible();
  });

  it('removes the Brick from the Remove item', async () => {
    const onDelete = vi.fn();
    renderItem({ onDelete });

    fireEvent.contextMenu(row());
    await userEvent.click(screen.getByRole('menuitem', { name: 'Remove' }));

    expect(onDelete).toHaveBeenCalledOnce();
  });

  it('offers Rename and Delete for a custom Brick of the App', async () => {
    const onDelete = vi.fn();
    render(
      <IntlProvider locale="en">
        <BrickItem
          brick={{ id: 'snack_counter', name: 'Camera', author: 'App' }}
          onRename={vi.fn()}
          onDelete={onDelete}
        />
      </IntlProvider>,
    );

    fireEvent.contextMenu(row());
    expect(
      within(screen.getByRole('menu'))
        .getAllByRole('menuitem')
        .map((item) => item.textContent),
    ).toEqual(['Rename', 'Delete']);
    await userEvent.click(screen.getByRole('menuitem', { name: 'Delete' }));

    expect(onDelete).toHaveBeenCalledOnce();
  });

  it('shows the version after the name of a catalogue Brick', () => {
    renderItem({ version: '0.2.0' });

    expect(row()).toHaveAccessibleName('Camera 0.2.0');
    expect(screen.getByText('0.2.0')).toBeVisible();
  });

  it('shows Custom instead of a version for a custom Brick of the App', () => {
    render(
      <IntlProvider locale="en">
        <BrickItem
          brick={{ id: 'snack_counter', name: 'Snack counter', author: 'App' }}
          version="0.2.0"
        />
      </IntlProvider>,
    );

    expect(
      screen.getByRole('button', { name: 'Snack counter Custom' }),
    ).toBeVisible();
    expect(screen.queryByText('0.2.0')).toBeNull();
  });

  it('shows only the name when the Brick has no version', () => {
    renderItem();

    expect(row()).toHaveTextContent(/^Camera$/);
  });

  it('has no context menu without onDelete', () => {
    renderItem();

    fireEvent.contextMenu(row());

    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('explains missing configuration files on the Brick name', async () => {
    renderItem({ brick: { ...brick, status: 'not_found' } });
    await userEvent.hover(screen.getByText('Camera'));

    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      'Missing configuration files',
    );
  });

  it('keeps click, double click, Enter and drag with a context menu', async () => {
    const onClick = vi.fn();
    const onDoubleClick = vi.fn();
    renderItem({
      onClick,
      onDoubleClick,
      onDelete: vi.fn(),
      onDragStart: vi.fn(),
    });

    await userEvent.dblClick(row());
    row().focus();
    await userEvent.keyboard('{Enter}');

    expect(onClick).toHaveBeenCalledTimes(2);
    expect(onDoubleClick).toHaveBeenCalledTimes(2);
    expect(row()).toHaveAttribute('draggable', 'true');
  });

  it('sets empty text/plain data, so a drop inserts no text', () => {
    const onDragStart = vi.fn();
    const onDragEnd = vi.fn();
    renderItem({ onDragStart, onDragEnd });
    const setData = vi.fn();

    fireEvent.dragStart(row(), { dataTransfer: { setData } });
    expect(setData).toHaveBeenCalledWith('text/plain', '');
    expect(onDragStart).toHaveBeenCalledWith(brick);
    fireEvent.dragEnd(row());
    expect(onDragEnd).toHaveBeenCalledOnce();
  });

  it('turns orange with a tooltip when the App’s version is not on the board', async () => {
    renderItem({
      version: '0.3.1',
      versionWarning: 'Version 0.3.1 isn’t installed on Kitchen board',
    });

    expect(row()).toHaveClass(styles['version-not-installed']);
    expect(screen.getByText('0.3.1')).toBeInTheDocument();
    await userEvent.hover(screen.getByText('Camera'));
    expect(
      await screen.findByText('Version 0.3.1 isn’t installed on Kitchen board'),
    ).toBeInTheDocument();
  });

  it('shows no version warning by default', () => {
    renderItem({ version: '0.4.0' });

    expect(row()).not.toHaveClass(styles['version-not-installed']);
  });
});
