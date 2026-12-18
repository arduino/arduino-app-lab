import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import {
  GroupContextMenuAction,
  GroupContextMenuArea,
} from './GroupContextMenuArea';

const renderArea = (actions: GroupContextMenuAction[]): void => {
  render(
    <GroupContextMenuArea label="Bricks" actions={actions}>
      <span>No bricks added yet</span>
    </GroupContextMenuArea>,
  );
};

describe('GroupContextMenuArea', () => {
  it('runs its action from the context menu of the area', async () => {
    const onAction = vi.fn();
    renderArea([{ id: 'add', label: 'Add brick', onAction }]);

    fireEvent.contextMenu(screen.getByText('No bricks added yet'));
    expect(screen.getByRole('menu', { name: 'Bricks' })).toBeVisible();
    await userEvent.click(screen.getByRole('menuitem', { name: 'Add brick' }));

    expect(onAction).toHaveBeenCalledOnce();
  });

  it('lists every action and runs the chosen one', async () => {
    const onAdd = vi.fn();
    const onImport = vi.fn();
    renderArea([
      { id: 'add', label: 'Add brick', onAction: onAdd },
      { id: 'import', label: 'Import brick', onAction: onImport },
    ]);

    fireEvent.contextMenu(screen.getByText('No bricks added yet'));
    expect(
      screen.getAllByRole('menuitem').map((item) => item.textContent),
    ).toEqual(['Add brick', 'Import brick']);
    await userEvent.click(
      screen.getByRole('menuitem', { name: 'Import brick' }),
    );

    expect(onImport).toHaveBeenCalledOnce();
    expect(onAdd).not.toHaveBeenCalled();
  });

  it('has no menu and blocks the browser menu without actions', () => {
    renderArea([]);

    const event = fireEvent.contextMenu(
      screen.getByText('No bricks added yet'),
    );

    expect(event).toBe(false);
    expect(screen.queryByRole('menu')).toBeNull();
  });
});
