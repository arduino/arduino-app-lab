import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { IntlProvider } from 'react-intl';
import { describe, expect, it, vi } from 'vitest';

import { MenuButton } from '../../../essential/menu';
import { Board } from '../../../setup';
import { BoardSwitcher } from './BoardSwitcher';

const usbBoard = {
  serial: 'usb-1',
  name: 'Desk board',
  type: 'Arduino UNO Q',
  connectionType: 'USB',
} as Board;
const networkBoard = {
  serial: 'net-1',
  name: 'Lab board',
  type: 'Arduino UNO Q',
  connectionType: 'Network',
} as Board;

const renderSwitcher = (boards: Board[]): (() => void) => {
  const selectBoard = vi.fn();
  render(
    <IntlProvider locale="en">
      <BoardSwitcher
        boards={boards}
        selectedBoard={usbBoard}
        selectBoard={selectBoard}
      >
        <MenuButton label="Switch board" />
      </BoardSwitcher>
    </IntlProvider>,
  );
  return selectBoard;
};

const openMenu = (): Promise<void> =>
  userEvent.click(screen.getByRole('button', { name: 'Switch board' }));

describe('BoardSwitcher', () => {
  it('checks the selected board and switches to another one', async () => {
    const selectBoard = renderSwitcher([usbBoard, networkBoard]);

    await openMenu();
    expect(
      screen.getByRole('menuitemradio', { name: /Desk board/ }),
    ).toHaveAttribute('aria-checked', 'true');
    await userEvent.click(
      screen.getByRole('menuitemradio', { name: /Lab board/ }),
    );

    expect(selectBoard).toHaveBeenCalledWith(networkBoard);
  });

  it('does nothing when the selected board is picked again', async () => {
    const selectBoard = renderSwitcher([usbBoard, networkBoard]);

    await openMenu();
    await userEvent.click(
      screen.getByRole('menuitemradio', { name: /Desk board/ }),
    );

    expect(selectBoard).not.toHaveBeenCalled();
  });

  it('shows a disabled item when there are no boards', async () => {
    renderSwitcher([]);

    await openMenu();

    expect(screen.getByRole('menuitemradio')).toHaveAttribute(
      'aria-disabled',
      'true',
    );
  });
});
