import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { AppLabDialog } from '../../../../../dialogs/app-lab/app-lab-dialog/AppLabDialog';
import { SketchLibrariesButton } from './SketchLibrariesButton';

const popover = (
  onAction = vi.fn(),
): Parameters<typeof SketchLibrariesButton>[0]['popover'] => ({
  text: 'To add a sketch library, your App must include a sketch folder containing:',
  listItems: ['sketch.ino', 'sketch.yaml'],
  actionLabel: 'Add sketch folder',
  onAction,
});

const renderButton = (
  props: Partial<Parameters<typeof SketchLibrariesButton>[0]> = {},
): ReturnType<typeof render> =>
  render(
    <>
      <SketchLibrariesButton
        label="Add sketch library"
        onClick={vi.fn()}
        popover={popover()}
        {...props}
      />
      <button>after</button>
    </>,
  );

const trigger = (): HTMLElement =>
  screen.getByRole('button', { name: 'Add sketch library' });
const action = (): HTMLElement =>
  screen.getByRole('button', { name: 'Add sketch folder' });

describe('SketchLibrariesButton', () => {
  it('is an ordinary button without a popover', async () => {
    const onClick = vi.fn();
    renderButton({ popover: undefined, onClick });

    await userEvent.click(trigger());

    expect(onClick).toHaveBeenCalledTimes(1);
    expect(trigger()).not.toHaveAttribute('aria-disabled');
    expect(screen.queryByText('sketch.ino')).toBeNull();
  });

  it('does nothing on a mouse click: no popover and no click', async () => {
    const onClick = vi.fn();
    renderButton({ onClick });

    const button = trigger();
    expect(button).toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(button);

    expect(onClick).not.toHaveBeenCalled();
    expect(screen.queryByText('sketch.ino')).toBeNull();
    expect(button).not.toHaveAttribute('aria-expanded', 'true');
  });

  it('opens the popover as a dialog on a touch press', async () => {
    const onClick = vi.fn();
    renderButton({ onClick });
    // jsdom has no PointerEvent, so react-aria reads touch events here.
    const touch = { identifier: 1, clientX: 0, clientY: 0 };

    const button = trigger();
    fireEvent.touchStart(button, {
      targetTouches: [touch],
      changedTouches: [touch],
    });
    fireEvent.touchEnd(button, { changedTouches: [touch] });

    expect(onClick).not.toHaveBeenCalled();
    expect(
      screen.getByRole('dialog', { name: 'Add sketch library' }),
    ).toHaveTextContent('sketch.ino');
    expect(button).toHaveAttribute('aria-expanded', 'true');
  });

  it('opens from the keyboard and closes on Escape, returning focus', async () => {
    renderButton();
    const user = userEvent.setup();
    await user.tab();

    await user.keyboard('{Enter}');
    expect(screen.getByRole('dialog')).toBeVisible();

    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(trigger()).toHaveFocus());
  });

  it('moves Tab to the action and Shift+Tab back, staying open', async () => {
    renderButton();
    const user = userEvent.setup();
    await user.tab();
    await user.keyboard('{Enter}');

    await user.tab();
    expect(action()).toHaveFocus();

    await user.tab({ shift: true });
    expect(screen.getByRole('dialog')).toBeVisible();
  });

  it('runs the action on Enter, closes and returns focus', async () => {
    const onAction = vi.fn();
    renderButton({ popover: popover(onAction) });
    const user = userEvent.setup();
    await user.tab();
    await user.keyboard('{Enter}');
    await user.tab();

    await user.keyboard('{Enter}');

    expect(onAction).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(trigger()).toHaveFocus());
  });

  it('leaves focus in a dialog that the action opens', async () => {
    const WithDialog = (): React.ReactElement => {
      const [open, setOpen] = useState(false);
      return (
        <>
          <SketchLibrariesButton
            label="Add sketch library"
            onClick={vi.fn()}
            popover={popover(vi.fn(() => setOpen(true)))}
          />
          <AppLabDialog
            open={open}
            onOpenChange={setOpen}
            title="Network settings"
          >
            <button>Connect</button>
          </AppLabDialog>
        </>
      );
    };
    render(<WithDialog />);
    const user = userEvent.setup();
    await user.tab();
    await user.keyboard('{Enter}');
    await user.tab();

    await user.keyboard('{Enter}');

    await waitFor(() =>
      expect(
        screen.getByRole('dialog', { name: 'Network settings' }),
      ).toContainElement(document.activeElement as HTMLElement),
    );
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(
      screen.getByRole('dialog', { name: 'Network settings' }),
    ).toContainElement(document.activeElement as HTMLElement);
  });

  it('closes the dialog on a press outside', async () => {
    renderButton();
    const user = userEvent.setup();
    await user.tab();
    await user.keyboard('{Enter}');

    await user.click(document.body);

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('closes the hover popover when the button is pressed', async () => {
    renderButton();
    const user = userEvent.setup();
    await user.hover(trigger());
    expect(await screen.findByText('sketch.ino')).toBeVisible();

    await user.click(trigger());

    await waitFor(() => expect(screen.queryByText('sketch.ino')).toBeNull());
  });

  it('is described by the popover text while closed', () => {
    renderButton();

    const description = document.getElementById(
      trigger().getAttribute('aria-describedby') as string,
    );
    expect(description).toHaveTextContent(
      'To add a sketch library, your App must include a sketch folder containing: sketch.ino sketch.yaml',
    );
  });

  it('opens on hover without moving focus, and closes when the pointer leaves', async () => {
    renderButton();
    const user = userEvent.setup();
    const after = screen.getByRole('button', { name: 'after' });
    after.focus();

    await user.hover(trigger());

    expect(screen.getByText('sketch.ino')).toBeVisible();
    expect(after).toHaveFocus();

    await user.hover(after);

    await waitFor(() => expect(screen.queryByText('sketch.ino')).toBeNull());
  });

  it('stays open while the pointer is on the popover, and runs its action', async () => {
    const onAction = vi.fn();
    renderButton({ popover: popover(onAction) });
    const user = userEvent.setup();

    await user.hover(trigger());
    await user.hover(await screen.findByText('sketch.ino'));
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(screen.getByText('sketch.ino')).toBeVisible();

    await user.click(action());

    expect(onAction).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.queryByText('sketch.ino')).toBeNull());
  });

  it('keeps the same focused button when the popover goes away', async () => {
    const { rerender } = renderButton();
    const user = userEvent.setup();
    await user.tab();
    const focused = trigger();

    rerender(
      <>
        <SketchLibrariesButton label="Add sketch library" onClick={vi.fn()} />
        <button>after</button>
      </>,
    );

    expect(trigger()).toBe(focused);
    expect(trigger()).toHaveFocus();
    expect(trigger()).not.toHaveAttribute('aria-disabled');
  });

  it('keeps an unavailable button focusable and inert', async () => {
    const onClick = vi.fn();
    renderButton({ popover: undefined, unavailable: true, onClick });

    await userEvent.click(trigger());

    expect(trigger()).toHaveAttribute('aria-disabled', 'true');
    expect(trigger()).not.toBeDisabled();
    expect(onClick).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
