import { fireEvent, render, screen } from '@testing-library/react';
import { IntlProvider } from 'react-intl';
import { describe, expect, it, vi } from 'vitest';

// Browser APIs jsdom lacks: the app-lab barrel this dialog imports from also
// pulls in the serial monitor, which constructs a web worker at import time,
// and the modal's scrollable body observes its parent.
vi.hoisted(() => {
  const noop = (): void => undefined;

  globalThis.Worker = class {
    addEventListener = noop;
    postMessage = noop;
    terminate = noop;
  } as unknown as typeof Worker;

  globalThis.ResizeObserver = class {
    observe = noop;
    unobserve = noop;
    disconnect = noop;
  } as unknown as typeof ResizeObserver;
});

import { FlashBoardDialog, FlashBoardDialogLogic } from './FlashBoardDialog';

const renderDialog = (
  overrides: Partial<ReturnType<FlashBoardDialogLogic>> = {},
): ReturnType<typeof render> => {
  const logic: FlashBoardDialogLogic = () => ({
    open: true,
    canSkip: true,
    confirmAction: vi.fn(),
    onOpenChange: vi.fn(),
    openFlasherTutorial: vi.fn(),
    ...overrides,
  });
  return render(
    <IntlProvider locale="en">
      <FlashBoardDialog logic={logic} />
    </IntlProvider>,
  );
};

describe('FlashBoardDialog', () => {
  it('offers to postpone the update when it is optional', () => {
    const onOpenChange = vi.fn();
    renderDialog({ onOpenChange });

    fireEvent.click(screen.getByText('Remind me later'));

    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('hides the postpone action when the update is mandatory', () => {
    renderDialog({ canSkip: false });

    expect(screen.queryByText('Remind me later')).toBeNull();
    expect(screen.getByText('Update')).toBeInTheDocument();
  });

  it('stays open when Escape is pressed', () => {
    const onOpenChange = vi.fn();
    renderDialog({ canSkip: false, onOpenChange });

    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });

    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('starts the update from the Update button', () => {
    const confirmAction = vi.fn();
    renderDialog({ confirmAction });

    fireEvent.click(screen.getByText('Update'));

    expect(confirmAction).toHaveBeenCalledTimes(1);
  });
});
