import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { IntlProvider } from 'react-intl';
import { describe, expect, it, vi } from 'vitest';

import { SessionActionsMenu } from './SessionActionsMenu';

const renderMenu = (
  pinned: boolean,
): { onRename: VoidFunction; onPin: VoidFunction; onDelete: VoidFunction } => {
  const handlers = { onRename: vi.fn(), onPin: vi.fn(), onDelete: vi.fn() };
  render(
    <IntlProvider locale="en">
      <SessionActionsMenu pinned={pinned} {...handlers} />
    </IntlProvider>,
  );
  return handlers;
};

const choose = async (item: string): Promise<void> => {
  await userEvent.click(
    screen.getByRole('button', { name: 'Session actions' }),
  );
  await userEvent.click(screen.getByRole('menuitem', { name: item }));
};

describe('SessionActionsMenu', () => {
  it('renames, pins and deletes a session', async () => {
    const { onRename, onPin, onDelete } = renderMenu(false);

    await choose('Rename');
    await choose('Pin Session');
    await choose('Delete');

    expect(onRename).toHaveBeenCalledOnce();
    expect(onPin).toHaveBeenCalledOnce();
    expect(onDelete).toHaveBeenCalledOnce();
  }, 15000);

  it('offers unpin for a pinned session', async () => {
    const { onPin } = renderMenu(true);

    await choose('Unpin Session');

    expect(onPin).toHaveBeenCalledOnce();
  });
});
