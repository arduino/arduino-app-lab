import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, ReactElement, useEffect, useRef, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { Select } from '../../../components-by-app/app-lab/essential/select';
import { AppLabDialog } from './AppLabDialog';

type DialogProps = Parameters<typeof AppLabDialog>[0];

const renderDialog = (
  props: Partial<DialogProps> = {},
): { onOpenChange: ReturnType<typeof vi.fn> } => {
  const onOpenChange = vi.fn();
  render(
    <AppLabDialog
      open
      title="Rename App"
      onOpenChange={onOpenChange}
      {...props}
    >
      {props.children ?? <input aria-label="Name" />}
    </AppLabDialog>,
  );
  return { onOpenChange };
};

describe('AppLabDialog', () => {
  it('is a modal dialog named by its title', () => {
    renderDialog();

    expect(screen.getByRole('dialog', { name: 'Rename App' })).toBeVisible();
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(
      'Rename App',
    );
  });

  it('is named by its aria-label when it has no title', () => {
    renderDialog({ title: undefined, 'aria-label': 'Updates available' });

    expect(
      screen.getByRole('dialog', { name: 'Updates available' }),
    ).toBeVisible();
  });

  it('closes from the header close button', async () => {
    const { onOpenChange } = renderDialog();
    const header = screen.getByRole('heading', { level: 2 }).parentElement!;

    await userEvent.click(header.querySelector('button')!);

    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('closes on Escape and on a click outside', async () => {
    const { onOpenChange } = renderDialog();

    await userEvent.keyboard('{Escape}');
    expect(onOpenChange).toHaveBeenLastCalledWith(false);

    onOpenChange.mockClear();
    const overlay = screen.getByRole('dialog').parentElement!.parentElement!;
    fireEvent.pointerDown(overlay);
    fireEvent.pointerUp(overlay);
    fireEvent.mouseDown(overlay);
    fireEvent.mouseUp(overlay);
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
  });

  it('cannot be closed when it is not closeable', async () => {
    const { onOpenChange } = renderDialog({ closeable: false });
    const header = screen.getByRole('heading', { level: 2 }).parentElement!;

    await userEvent.keyboard('{Escape}');

    expect(header.querySelector('button')).toBeNull();
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('keeps the close button but ignores Escape when it is not dismissable', async () => {
    const { onOpenChange } = renderDialog({ isDismissable: false });
    const header = screen.getByRole('heading', { level: 2 }).parentElement!;

    await userEvent.keyboard('{Escape}');
    expect(onOpenChange).not.toHaveBeenCalled();

    await userEvent.click(header.querySelector('button')!);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('closes an open select on Escape before the dialog', async () => {
    const { onOpenChange } = renderDialog({
      children: (
        <Select
          aria-label="Target"
          items={[
            { id: 'a', label: 'Arduino UNO Q' },
            { id: 'b', label: 'Arduino VENTUNO Q' },
          ]}
          defaultValue="a"
        />
      ),
    });

    await userEvent.click(screen.getByRole('button', { name: /Target/ }));
    expect(screen.getByRole('listbox')).toBeVisible();

    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(onOpenChange).not.toHaveBeenCalled();
    await waitFor(
      () =>
        expect(screen.getByRole('button', { name: /Target/ })).toHaveFocus(),
      { timeout: 3000 },
    );

    await userEvent.keyboard('{Escape}');
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('submits on Enter in a field', async () => {
    const onSubmit = vi.fn();
    renderDialog({ onSubmit });

    await userEvent.type(
      screen.getByRole('textbox', { name: 'Name' }),
      'x{Enter}',
    );

    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('keeps focus on a field that focuses itself', () => {
    const FocusedField = (): ReactElement => {
      const ref = useRef<HTMLInputElement>(null);
      useEffect(() => ref.current?.focus(), []);
      return <input ref={ref} aria-label="Name" />;
    };
    renderDialog({ children: <FocusedField /> });

    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveFocus();
  });

  it('forwards its ref to the element around the dialog', () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <AppLabDialog ref={ref} open title="Rename App">
        content
      </AppLabDialog>,
    );

    expect(ref.current).toContainElement(screen.getByRole('dialog'));
  });

  it('closes and reopens from its owner', async () => {
    const Owner = (): ReactElement => {
      const [open, setOpen] = useState(true);
      return (
        <>
          <button onClick={(): void => setOpen(true)}>Open</button>
          <AppLabDialog open={open} onOpenChange={setOpen} title="Rename App">
            content
          </AppLabDialog>
        </>
      );
    };
    render(<Owner />);

    await userEvent.keyboard('{Escape}');
    await vi.waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

    await userEvent.click(screen.getByRole('button', { name: 'Open' }));
    expect(screen.getByRole('dialog', { name: 'Rename App' })).toBeVisible();
  });
});
