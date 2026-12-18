import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { IntlProvider } from 'react-intl';
import { describe, expect, it, vi } from 'vitest';

import LibraryItem from './LibraryItem';

const renderItem = (onDelete?: () => void): void => {
  render(
    <IntlProvider locale="en">
      <LibraryItem name="Servo" version="1.2.0" onDelete={onDelete} />
    </IntlProvider>,
  );
};

const row = (): HTMLElement =>
  screen.getByRole('button', { name: /Servo/, hidden: true });

describe('LibraryItem', () => {
  it('removes the library from its context menu', async () => {
    const onDelete = vi.fn();
    renderItem(onDelete);

    fireEvent.contextMenu(row());
    await userEvent.click(screen.getByRole('menuitem', { name: 'Remove' }));

    expect(onDelete).toHaveBeenCalledOnce();
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('marks the row while its context menu is open', async () => {
    renderItem(vi.fn());

    fireEvent.contextMenu(row());
    await screen.findByRole('menu');

    expect(row()).toHaveAttribute('data-open', 'true');
  });

  it('has no context menu without onDelete', () => {
    renderItem();

    fireEvent.contextMenu(row());

    expect(screen.queryByRole('menu')).toBeNull();
  });
});
