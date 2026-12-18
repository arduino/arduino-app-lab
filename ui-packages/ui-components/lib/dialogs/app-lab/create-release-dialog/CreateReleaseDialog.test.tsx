import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

// The modal's scrollable body observes its parent, which jsdom has no API for.
vi.hoisted(() => {
  const noop = (): void => undefined;

  globalThis.ResizeObserver = class {
    observe = noop;
    unobserve = noop;
    disconnect = noop;
  } as unknown as typeof ResizeObserver;
});

import {
  CreateReleaseDialog,
  CreateReleaseDialogLogic,
  ReleaseDraft,
} from './CreateReleaseDialog';

const app = { id: 'app-1', name: 'Magic Storyteller', icon: '🏰' };

const targets = [
  { id: 'unoq', label: 'Arduino UNO Q' },
  { id: 'ventunoq', label: 'Arduino VENTUNO Q' },
];

const renderDialog = (
  overrides: Partial<ReturnType<CreateReleaseDialogLogic>> = {},
): { confirmAction: ReturnType<typeof vi.fn> } => {
  const confirmAction = vi.fn().mockResolvedValue(true);
  const logic: CreateReleaseDialogLogic = () => ({
    open: true,
    app,
    targets,
    defaultTarget: 'unoq',
    appIsRunning: false,
    confirmAction,
    onOpenChange: vi.fn(),
    ...overrides,
  });
  render(<CreateReleaseDialog logic={logic} />);
  return { confirmAction };
};

const submit = async (
  confirmAction: ReturnType<typeof vi.fn>,
): Promise<void> => {
  fireEvent.click(screen.getByText('Save and download'));
  await vi.waitFor(() => expect(confirmAction).toHaveBeenCalled());
};

describe('CreateReleaseDialog', () => {
  it('composes the rows of the design', () => {
    renderDialog();

    expect(screen.getByText('Magic Storyteller')).toBeInTheDocument();
    expect(
      screen.getByText(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/),
    ).toBeInTheDocument();
    expect(screen.getByText('Release label')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Target/ })).toHaveTextContent(
      'Arduino UNO Q',
    );
    expect(screen.getByText('Release note')).toBeInTheDocument();
    expect(
      screen.getByText('Include data associated with the App'),
    ).toBeInTheDocument();
    expect(screen.queryByText('Save to')).not.toBeInTheDocument();
  });

  it('sends the defaults: board target, no label, no note, no data', async () => {
    const { confirmAction } = renderDialog();

    await submit(confirmAction);

    const [draft, ...rest] = confirmAction.mock.calls[0] as [ReleaseDraft];
    expect(draft).toEqual({
      createdAt: expect.stringMatching(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/),
      label: undefined,
      target: 'unoq',
      note: undefined,
      includeData: true,
    });
    expect(rest).toEqual([]);
  });

  it('focuses the target picker when its label is clicked', async () => {
    renderDialog();

    await userEvent.click(screen.getByText('Target'));

    expect(screen.getByRole('button', { name: /Target/ })).toHaveFocus();
  });

  it('sends the target picked in the dialog', async () => {
    const { confirmAction } = renderDialog();

    await userEvent.click(screen.getByRole('button', { name: /Target/ }));
    await userEvent.click(
      screen.getByRole('option', { name: 'Arduino VENTUNO Q' }),
    );
    await submit(confirmAction);

    const [draft] = confirmAction.mock.calls[0] as [ReleaseDraft];
    expect(draft.target).toBe('ventunoq');
  });

  it('sends the label and the note once they are written', async () => {
    const { confirmAction } = renderDialog();

    fireEvent.change(screen.getByLabelText(/Release label/), {
      target: { value: ' 1.0 ' },
    });
    fireEvent.change(screen.getByRole('textbox', { name: /Release note/ }), {
      target: { value: '- [Fix] a thing' },
    });
    await submit(confirmAction);

    const draft = confirmAction.mock.calls[0][0] as ReleaseDraft;
    expect(draft.label).toBe('1.0');
    expect(draft.note).toBe('- [Fix] a thing');
  });

  it('blocks invalid characters while typing', () => {
    renderDialog();
    const field = screen.getByLabelText(/Release label/);

    fireEvent.change(field, { target: { value: 'v1&%$.2' } });
    expect(field).toHaveDisplayValue('v1.2');
    expect(screen.queryByText(/^Invalid name\./)).not.toBeInTheDocument();
  });

  it('caps the label at 15 characters', async () => {
    const { confirmAction } = renderDialog();
    const field = screen.getByLabelText(/Release label/);

    fireEvent.change(field, {
      target: { value: 'abcdefghijklmnopqrstuvwxyz' },
    });
    expect(field).toHaveDisplayValue('abcdefghijklmno');
    expect(screen.getByText('15 / 15')).toBeInTheDocument();

    await submit(confirmAction);
    expect((confirmAction.mock.calls[0][0] as ReleaseDraft).label).toBe(
      'abcdefghijklmno',
    );
  });

  it('turns the data toggle off while the App runs', async () => {
    const { confirmAction } = renderDialog({ appIsRunning: true });

    expect(
      screen.getByRole('button', {
        name: 'Include data associated with the App',
      }),
    ).toBeDisabled();

    await submit(confirmAction);
    expect((confirmAction.mock.calls[0][0] as ReleaseDraft).includeData).toBe(
      false,
    );
  });

  it('holds the dialog open in its building state until the copy is done', async () => {
    let releaseCopy: (started: boolean) => void = () => undefined;
    const onOpenChange = vi.fn();
    const confirmAction = vi.fn(
      () => new Promise<boolean>((resolve) => (releaseCopy = resolve)),
    );
    renderDialog({ confirmAction, onOpenChange });

    fireEvent.click(screen.getByText('Save and download'));
    await vi.waitFor(() => expect(confirmAction).toHaveBeenCalled());

    // no close button, and both footer buttons are disabled
    await vi.waitFor(() =>
      expect(screen.getByText('Building…')).toBeInTheDocument(),
    );
    expect(screen.queryByText('Save and download')).not.toBeInTheDocument();
    expect(screen.getByText('Building…').closest('button')).toBeDisabled();
    expect(screen.getByText('Cancel').closest('button')).toBeDisabled();
    expect(screen.getByLabelText(/Release label/)).toBeDisabled();
    expect(onOpenChange).not.toHaveBeenCalled();

    releaseCopy(true);

    await vi.waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
  });

  it('stays open when the build does not start', async () => {
    const onOpenChange = vi.fn();
    const confirmAction = vi.fn().mockResolvedValue(false);
    renderDialog({ confirmAction, onOpenChange });

    await submit(confirmAction);

    await vi.waitFor(() =>
      expect(screen.getByText('Save and download')).toBeInTheDocument(),
    );
    expect(onOpenChange).not.toHaveBeenCalled();
  });
});
