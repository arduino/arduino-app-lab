import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { IntlProvider } from 'react-intl';
import { describe, expect, it, vi } from 'vitest';

import AppItem from './AppItem';
import { AppItemProps } from './AppItem.type';

const actions = (): Required<
  Pick<
    AppItemProps,
    'onRename' | 'onDuplicate' | 'onExport' | 'onSetAsDefault' | 'onDelete'
  >
> => ({
  onRename: vi.fn(),
  onDuplicate: vi.fn(),
  onExport: vi.fn(),
  onSetAsDefault: vi.fn(),
  onDelete: vi.fn(),
});

const renderItem = (
  props: Partial<AppItemProps> = {},
): { onOpenApp: () => void } => {
  const onOpenApp = vi.fn();
  render(
    <IntlProvider locale="en">
      <AppItem
        id="app-1"
        name="Blink"
        description="Blinks a LED"
        status="stopped"
        onOpen={onOpenApp}
        {...props}
      />
    </IntlProvider>,
  );
  return { onOpenApp };
};

const card = (): HTMLElement => screen.getByRole('button', { name: /Blink/ });

const openFromButton = async (): Promise<void> => {
  await userEvent.hover(screen.getByText('Blink'));
  await userEvent.click(screen.getByRole('button', { name: 'App actions' }));
};

const itemNames = (): string[] =>
  Array.from(
    screen.getByRole('menu').querySelectorAll('[role^="menuitem"]'),
    (item) => item.textContent ?? '',
  );

describe('AppItem', () => {
  it('shows the same actions from the 3-dots button and from right-click', async () => {
    renderItem(actions());

    await openFromButton();
    const fromButton = itemNames();
    await userEvent.keyboard('{Escape}');

    fireEvent.contextMenu(card());
    const fromContextMenu = itemNames();

    expect(fromButton).toEqual([
      'Rename',
      'Duplicate',
      'Export App',
      'Run at startup',
      'Delete',
    ]);
    expect(fromContextMenu).toEqual(fromButton);
  });

  it('runs an action without opening the app', async () => {
    const props = actions();
    const { onOpenApp } = renderItem(props);

    await openFromButton();
    await userEvent.click(screen.getByRole('menuitem', { name: 'Rename' }));

    expect(props.onRename).toHaveBeenCalledOnce();
    expect(onOpenApp).not.toHaveBeenCalled();
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('toggles run at startup and keeps the menu open', async () => {
    const props = actions();
    renderItem({ ...props, isDefault: true });

    fireEvent.contextMenu(card());
    const item = screen.getByRole('menuitemcheckbox', {
      name: 'Run at startup',
    });
    expect(item).toHaveAttribute('aria-checked', 'true');

    await userEvent.click(item);

    expect(props.onSetAsDefault).toHaveBeenCalledOnce();
    expect(screen.getByRole('menu')).toBeInTheDocument();
  });

  it('keeps create release disabled while a release is in progress', async () => {
    const onCreateRelease = vi.fn();
    renderItem({
      onCreateRelease,
      createReleaseDisabledReason: 'A release is being created',
    });

    fireEvent.contextMenu(card());
    const item = screen.getByRole('menuitem', { name: 'Create release' });
    expect(item).toHaveAttribute('aria-disabled', 'true');

    await userEvent.click(item);

    expect(onCreateRelease).not.toHaveBeenCalled();
  });

  it('hides delete for an example app', () => {
    renderItem({ ...actions(), example: true });

    fireEvent.contextMenu(card());

    expect(screen.queryByRole('menuitem', { name: 'Delete' })).toBeNull();
  });

  it('starts the menu with an item when only the later sections have one', () => {
    renderItem({ onSetAsDefault: vi.fn(), onDelete: vi.fn() });

    fireEvent.contextMenu(card());

    const menu = screen.getByRole('menu');
    expect(menu.querySelectorAll('[role="separator"]')).toHaveLength(1);
    expect(menu.firstElementChild?.getAttribute('role')).not.toBe('separator');
  });

  it('has no menu when every action is hidden', () => {
    renderItem({ example: true, onDelete: vi.fn() });

    fireEvent.contextMenu(card());

    expect(screen.queryByRole('menu')).toBeNull();
    expect(screen.queryByRole('button', { name: 'App actions' })).toBeNull();
  });

  it('opens the app on click and with the keyboard', async () => {
    const { onOpenApp } = renderItem(actions());

    await userEvent.click(screen.getByText('Blink'));
    card().focus();
    await userEvent.keyboard('{Enter}');

    expect(onOpenApp).toHaveBeenCalledTimes(2);
  });

  it('does not open the app on Ctrl+Enter, the macOS context menu shortcut', async () => {
    const { onOpenApp } = renderItem(actions());

    card().focus();
    await userEvent.keyboard('{Control>}{Enter}{/Control}');

    expect(onOpenApp).not.toHaveBeenCalled();
  });

  it('opens the context menu on the focused card', () => {
    renderItem(actions());

    card().focus();
    fireEvent.contextMenu(document.activeElement!);

    expect(screen.getByRole('menuitem', { name: 'Rename' })).toBeVisible();
  });

  it('marks the card as open while its context menu is open', async () => {
    renderItem(actions());
    const appCard = card();

    fireEvent.contextMenu(appCard);
    expect(appCard).toHaveAttribute('data-open', 'true');

    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).toBeNull();
    expect(appCard).not.toHaveAttribute('data-open');
  });

  it('has no menu without actions', () => {
    renderItem();

    fireEvent.contextMenu(card());

    expect(screen.queryByRole('menu')).toBeNull();
    expect(screen.queryByRole('button', { name: 'App actions' })).toBeNull();
  });

  it('is not a button without onOpen and actions', () => {
    renderItem({ onOpen: undefined });

    expect(screen.queryByRole('button')).toBeNull();
  });
});
