import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { AppLabDialog } from '../dialogs/app-lab/app-lab-dialog/AppLabDialog';
import { dismissSnackbar, snackbar, SnackbarProvider } from '.';

afterEach(() => {
  act(() => dismissSnackbar());
});

describe('SnackbarProvider', () => {
  it('renders snackbars in a layer that dialogs treat as their own', async () => {
    render(<SnackbarProvider />);

    act(() => {
      snackbar({ message: 'Saved' });
    });

    const message = await screen.findByText('Saved');
    expect(message.closest('[data-react-aria-top-layer]')).not.toBeNull();
  });

  it('runs a snackbar action without closing an open dialog', async () => {
    const onOpenChange = vi.fn();
    const onAction = vi.fn();
    render(
      <>
        <AppLabDialog open title="Rename App" onOpenChange={onOpenChange}>
          content
        </AppLabDialog>
        <SnackbarProvider />
      </>,
    );

    act(() => {
      snackbar({
        message: 'Board disconnected',
        actions: [{ text: 'Retry', onClick: onAction }],
      });
    });
    const retry = await screen.findByRole('button', {
      name: 'Retry',
      hidden: true,
    });
    fireEvent.mouseDown(retry);
    fireEvent.mouseUp(retry);
    fireEvent.click(retry);

    expect(onAction).toHaveBeenCalledTimes(1);
    expect(onOpenChange).not.toHaveBeenCalled();
  });
});
