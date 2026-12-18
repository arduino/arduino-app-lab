import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { BrickVersionDialog } from './BrickVersionDialog';

const Icon = (): null => null;

const renderDialog = (
  onConfirm: () => Promise<void>,
  ConfirmIcon?: () => null,
): { onOpenChange: ReturnType<typeof vi.fn> } => {
  const onOpenChange = vi.fn();
  render(
    <BrickVersionDialog
      open
      onOpenChange={onOpenChange}
      title="Uninstall a version"
      Icon={Icon}
      bodyTitle="Uninstall 0.4.0?"
      description="The version is removed from the board."
      confirmLabel="Uninstall"
      ConfirmIcon={ConfirmIcon}
      onConfirm={onConfirm}
    />,
  );
  return { onOpenChange };
};

describe('BrickVersionDialog', () => {
  it('cannot be closed while the action runs', async () => {
    let finish: () => void = () => undefined;
    const onConfirm = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        }),
    );
    const { onOpenChange } = renderDialog(onConfirm);

    await userEvent.click(screen.getByRole('button', { name: 'Uninstall' }));

    expect(onConfirm).toHaveBeenCalledOnce();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();

    await userEvent.keyboard('{Escape}');
    const header = screen.getByRole('heading', { level: 2 }).parentElement!;
    await userEvent.click(header.querySelector('button')!);

    expect(onOpenChange).not.toHaveBeenCalled();

    finish();

    await vi.waitFor(() => {
      expect(onOpenChange).toHaveBeenCalledWith(false);
    });
  });

  it('closes from Cancel when no action runs', async () => {
    const { onOpenChange } = renderDialog(vi.fn(() => Promise.resolve()));

    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('names a confirm button with an icon once', () => {
    renderDialog(
      vi.fn(() => Promise.resolve()),
      Icon,
    );

    expect(
      screen.getByRole('button', { name: 'Uninstall' }),
    ).toBeInTheDocument();
  });
});
