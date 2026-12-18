import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { IntlProvider } from 'react-intl';
import { describe, expect, it, vi } from 'vitest';

import { AppActionsMenu, AppActionsMenuProps } from './AppActionsMenu';

const renderMenu = (
  variant: AppActionsMenuProps['variant'],
): Pick<AppActionsMenuProps, 'onCreateApp' | 'onImportApp'> => {
  const handlers = { onCreateApp: vi.fn(), onImportApp: vi.fn() };
  render(
    <IntlProvider locale="en">
      <AppActionsMenu {...handlers} label="Create" variant={variant} />
    </IntlProvider>,
  );
  return handlers;
};

describe('AppActionsMenu', () => {
  it.each(['icon', 'button'] as const)(
    'creates and imports Apps from the %s trigger',
    async (variant) => {
      const { onCreateApp, onImportApp } = renderMenu(variant);
      const trigger = screen.getByRole('button', { name: /^Create/ });

      await userEvent.click(trigger);
      expect(
        screen.getAllByRole('menuitem').map((item) => item.textContent),
      ).toEqual(['Create new App', 'Import or install App']);
      await userEvent.click(
        screen.getByRole('menuitem', { name: 'Create new App' }),
      );
      await userEvent.click(trigger);
      await userEvent.click(
        screen.getByRole('menuitem', { name: 'Import or install App' }),
      );

      expect(onCreateApp).toHaveBeenCalledOnce();
      expect(onImportApp).toHaveBeenCalledOnce();
    },
  );
});
