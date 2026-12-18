import { AppDetailedInfo } from '@cloud-editor-mono/infrastructure';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { IntlProvider } from 'react-intl';
import { describe, expect, it, vi } from 'vitest';

import AppTitle from './AppTitle.feat';
import { AppAction, AppTitleLogic } from './AppTitle.type';

const app = {
  id: 'blink',
  name: 'Blink LED',
  icon: '💡',
  status: 'stopped',
} as AppDetailedInfo;

const closedDialog = { open: false, onOpenChange: vi.fn() };

const renderTitle = (
  overrides: Partial<ReturnType<AppTitleLogic>> = {},
): ReturnType<AppTitleLogic> => {
  const state: ReturnType<AppTitleLogic> = {
    app,
    appStatus: 'stopped',
    name: app.name,
    editing: false,
    setAsDefaultApp: vi.fn(() => Promise.resolve()),
    openApp: vi.fn(),
    onAppNameChange: vi.fn(),
    onAppAction: vi.fn(),
    onResetAppName: vi.fn(),
    onRenameApp: vi.fn(),
    onUpdateAppIcon: vi.fn(() => Promise.resolve(true)),
    deleteAppDialogLogic: () => ({
      ...closedDialog,
      confirmAction: vi.fn(() => Promise.resolve(true)),
    }),
    createAppDialogLogic: () => ({
      ...closedDialog,
      confirmAction: vi.fn(() => Promise.resolve(true)),
      sendNotification: vi.fn(),
    }),
    publishAppDialogLogic: () => ({
      ...closedDialog,
      onPublish: vi.fn(),
      isLoading: false,
    }),
    exportAppDialogLogic: () => ({
      ...closedDialog,
      onExport: vi.fn(),
      isLoading: false,
      error: undefined,
      reset: vi.fn(),
    }),
    releaseInfoDialogLogic: () => closedDialog,
    ...overrides,
  };
  render(
    <QueryClientProvider client={new QueryClient()}>
      <IntlProvider locale="en">
        <AppTitle appTitleLogic={(): ReturnType<AppTitleLogic> => state} />
      </IntlProvider>
    </QueryClientProvider>,
  );
  return state;
};

const openMenu = async (): Promise<string[]> => {
  await userEvent.click(screen.getByRole('button', { name: 'App actions' }));
  return Array.from(
    screen.getByRole('menu').querySelectorAll('[role^="menuitem"]'),
    (item) => item.textContent ?? '',
  );
};

describe('AppTitle menu', () => {
  it('lists the App actions and the startup toggle', async () => {
    renderTitle();

    expect(await openMenu()).toEqual([
      'Rename',
      'Duplicate',
      'Publish on Project Hub',
      'Create release',
      'Export App',
      'Delete',
      'Run at startup',
    ]);
  });

  it('runs an App action', async () => {
    const { onAppAction } = renderTitle();

    await openMenu();
    await userEvent.click(screen.getByRole('menuitem', { name: 'Duplicate' }));

    expect(onAppAction).toHaveBeenCalledWith(AppAction.Duplicate);
  });

  it('turns run at startup on and keeps the menu open', async () => {
    const { setAsDefaultApp } = renderTitle();

    await openMenu();
    await userEvent.click(
      screen.getByRole('menuitemcheckbox', { name: 'Run at startup' }),
    );

    expect(setAsDefaultApp).toHaveBeenCalledWith(true);
    expect(screen.getByRole('menu')).toBeVisible();
  });

  it('turns run at startup off for the startup App', async () => {
    const { setAsDefaultApp } = renderTitle({ defaultApp: app });

    await openMenu();
    const toggle = screen.getByRole('menuitemcheckbox', {
      name: 'Run at startup',
    });
    expect(toggle).toHaveAttribute('aria-checked', 'true');
    await userEvent.click(toggle);

    expect(setAsDefaultApp).toHaveBeenCalledWith(false);
  });

  it('has no menu for an example App', () => {
    renderTitle({ app: { ...app, example: true } });

    expect(screen.queryByRole('button', { name: 'App actions' })).toBeNull();
  });
});
