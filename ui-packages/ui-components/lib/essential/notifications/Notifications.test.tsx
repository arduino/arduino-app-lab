import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import Notifications from './Notifications';
import { ToastNotification, ToastType } from './notifications.type';

describe('Notifications', () => {
  it('renders a toast', async () => {
    const notification: ToastNotification = {
      message: 'Sketch saved',
      toastId: 'saved',
      toastType: ToastType.Persistent,
    };

    render(
      <Notifications
        notificationLogic={(): {
          latestToastNotification: ToastNotification | null;
        } => ({ latestToastNotification: notification })}
      />,
    );

    expect(await screen.findByText('Sketch saved')).toBeInTheDocument();
  });
});
