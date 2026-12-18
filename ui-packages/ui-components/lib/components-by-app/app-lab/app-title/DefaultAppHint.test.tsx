import { AppDetailedInfo } from '@cloud-editor-mono/infrastructure';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { IntlProvider } from 'react-intl';
import { describe, expect, it, vi } from 'vitest';

import { Menu, MenuButton, MenuItem, MenuTrigger } from '../essential/menu';
import { DefaultAppHint } from './DefaultAppHint';

const otherApp = { id: 'other', name: 'Blink' } as AppDetailedInfo;

const renderHint = (defaultApp?: AppDetailedInfo): (() => void) => {
  const openApp = vi.fn();
  render(
    <IntlProvider locale="en">
      <MenuTrigger
        footer={<DefaultAppHint defaultApp={defaultApp} openApp={openApp} />}
      >
        <MenuButton label="App actions" />
        <Menu>
          <MenuItem id="duplicate">Duplicate</MenuItem>
        </Menu>
      </MenuTrigger>
    </IntlProvider>,
  );
  return openApp;
};

describe('DefaultAppHint', () => {
  it('opens the current startup App from its link and closes the menu', async () => {
    const openApp = renderHint(otherApp);

    await userEvent.click(screen.getByRole('button', { name: 'App actions' }));
    await userEvent.click(screen.getByRole('link', { name: 'Blink' }));

    expect(openApp).toHaveBeenCalledWith(otherApp);
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('explains running at startup when no other App does', async () => {
    renderHint();

    await userEvent.click(screen.getByRole('button', { name: 'App actions' }));

    expect(screen.getByText(/set as the startup App/)).toBeVisible();
    expect(screen.queryByRole('link')).toBeNull();
  });
});
