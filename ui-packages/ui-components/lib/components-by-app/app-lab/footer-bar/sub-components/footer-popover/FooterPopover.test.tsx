import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { IntlProvider } from 'react-intl';
import { describe, expect, it, vi } from 'vitest';

vi.hoisted(() => {
  const noop = (): void => undefined;

  globalThis.Worker = class {
    addEventListener = noop;
    postMessage = noop;
    terminate = noop;
  } as unknown as typeof Worker;
});

import { Network } from '../network/Network';
import { Notification } from '../notification/Notification';
import { System } from '../system/System';

const renderInFooter = (ui: React.ReactElement): void => {
  render(<IntlProvider locale="en">{ui}</IntlProvider>);
};

const trigger = (): HTMLElement =>
  document.querySelector('[aria-expanded]') as HTMLElement;

const footerTriggers = [
  {
    name: 'Notification',
    popover: 'Notifications',
    ui: (
      <Notification
        notifications={[]}
        newNotifications={0}
        resetNewNotifications={vi.fn()}
      />
    ),
  },
  {
    name: 'Network',
    popover: 'Network info',
    ui: <Network networkItem={undefined} boardIP="192.168.1.1" />,
  },
  {
    name: 'System',
    popover: 'System stats',
    ui: (
      <System
        systemResources={{
          root: {},
          user: {},
          ram: {},
          cpu: {},
          npu: {},
          network: {},
        }}
      />
    ),
  },
];

describe.each(footerTriggers)('$name footer popover', ({ ui, popover }) => {
  const open = async (): Promise<void> => {
    renderInFooter(ui);
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(trigger());
    expect(screen.getByRole('dialog', { name: popover })).toBeVisible();
    expect(trigger()).toHaveAttribute('aria-expanded', 'true');
  };

  it('opens on click', open);

  it('closes on Escape and stays closed', async () => {
    await open();

    await userEvent.keyboard('{Escape>}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(trigger()).toHaveFocus());
    await userEvent.keyboard('{/Escape}');

    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('closes on a press outside and stays closed', async () => {
    await open();

    await userEvent.click(document.body);

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('closes when its trigger is pressed again', async () => {
    await open();

    await userEvent.click(trigger());

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });
});

describe('Network footer popover', () => {
  it('closes and runs the change action', async () => {
    const onClick = vi.fn();
    renderInFooter(
      <Network networkItem={{ label: 'office', onClick }} boardIP={null} />,
    );
    await userEvent.click(trigger());

    await userEvent.click(screen.getByRole('button', { name: 'Change' }));

    expect(onClick).toHaveBeenCalledOnce();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });
});
