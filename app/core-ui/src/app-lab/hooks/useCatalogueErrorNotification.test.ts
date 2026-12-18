import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useCatalogueErrorNotification } from './useCatalogueErrorNotification';

const h = vi.hoisted(() => ({
  sendAppLabNotification: vi.fn(),
  dismissSnackbar: vi.fn(),
}));

vi.mock('../features/notifications', () => ({
  sendAppLabNotification: h.sendAppLabNotification,
}));

vi.mock(
  '@cloud-editor-mono/ui-components/lib/components-by-app/app-lab',
  () => ({
    dismissSnackbar: h.dismissSnackbar,
  }),
);

const ID = 'catalogue-error';

type Props = {
  isPending: boolean;
  isError: boolean;
  errorCount?: number;
  retry?: () => void;
};

const renderNotification = (
  initial: Props,
): ReturnType<typeof renderHook<void, Props>> =>
  renderHook(
    ({ isPending, isError, errorCount = 0, retry = vi.fn() }: Props) =>
      useCatalogueErrorNotification({
        id: ID,
        message: 'Items could not be loaded.',
        actionText: 'Reload',
        isPending,
        isError,
        errorCount,
        retry,
      }),
    { initialProps: initial },
  );

beforeEach(() => {
  vi.clearAllMocks();
});

describe('useCatalogueErrorNotification', () => {
  it('sends nothing while loading or without an error', () => {
    const { rerender } = renderNotification({
      isPending: false,
      isError: false,
    });
    rerender({ isPending: true, isError: true });

    expect(h.sendAppLabNotification).not.toHaveBeenCalled();
  });

  it('shows the given message and action, which dismisses the snackbar and retries', () => {
    const retry = vi.fn();
    renderNotification({ isPending: false, isError: true, retry });

    expect(h.sendAppLabNotification).toHaveBeenCalledOnce();
    const [notification] = h.sendAppLabNotification.mock.calls[0];
    expect(notification).toMatchObject({
      id: `${ID}-0`,
      variant: 'error',
      duration: 10000,
      message: 'Items could not be loaded.',
      actions: [{ text: 'Reload' }],
    });

    const dismiss = vi.fn();
    notification.actions[0].onClick({ dismiss });
    expect(dismiss).toHaveBeenCalledOnce();
    expect(retry).toHaveBeenCalledOnce();
  });

  it('shows it again under a new id when a retry fails again', () => {
    const { rerender } = renderNotification({
      isPending: false,
      isError: true,
    });
    rerender({ isPending: true, isError: true });
    rerender({ isPending: false, isError: true, errorCount: 1 });

    expect(h.sendAppLabNotification).toHaveBeenCalledTimes(2);
    expect(h.sendAppLabNotification.mock.calls[1][0].id).toBe(`${ID}-1`);
  });

  it('shows it again when a retry fails in the render that started it', () => {
    const { rerender } = renderNotification({
      isPending: false,
      isError: true,
      errorCount: 1,
    });
    rerender({ isPending: false, isError: true, errorCount: 2 });

    expect(h.sendAppLabNotification).toHaveBeenCalledTimes(2);
  });

  it('closes the snackbar when a retry starts, the request succeeds or the catalogue closes', () => {
    const { rerender, unmount } = renderNotification({
      isPending: false,
      isError: true,
    });
    rerender({ isPending: true, isError: true });
    expect(h.dismissSnackbar).toHaveBeenCalledWith(`${ID}-0`);

    rerender({ isPending: false, isError: true });
    rerender({ isPending: false, isError: false });
    expect(h.dismissSnackbar).toHaveBeenCalledTimes(2);

    rerender({ isPending: false, isError: true });
    unmount();
    expect(h.dismissSnackbar).toHaveBeenCalledTimes(3);
  });

  it('runs the latest retry when the action is clicked after retry changed', () => {
    const first = vi.fn();
    const second = vi.fn();
    const { rerender } = renderNotification({
      isPending: false,
      isError: true,
      retry: first,
    });
    rerender({ isPending: false, isError: true, retry: second });

    expect(h.sendAppLabNotification).toHaveBeenCalledOnce();
    const [notification] = h.sendAppLabNotification.mock.calls[0];
    notification.actions[0].onClick({ dismiss: vi.fn() });
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledOnce();
  });
});
