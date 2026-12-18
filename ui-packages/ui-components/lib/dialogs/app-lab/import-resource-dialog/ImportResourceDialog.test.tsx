import { RELEASE_ALREADY_INSTALLED_ERROR } from '@cloud-editor-mono/infrastructure';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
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

import { ImportResourceDialog } from './ImportResourceDialog';
import { ImportResourceLogic, ImportStatus } from './ImportResourceDialog.type';

const renderFailed = (
  failure: Partial<ReturnType<ImportResourceLogic>>,
): ReturnType<typeof vi.fn> => {
  const onOpenChange = vi.fn();
  render(
    <QueryClientProvider client={new QueryClient()}>
      <IntlProvider locale="en">
        <ImportResourceDialog
          logic={(): ReturnType<ImportResourceLogic> => ({
            open: true,
            status: ImportStatus.UploadFailed,
            onOpenChange,
            startImport: vi.fn(),
            type: 'app',
            ...failure,
          })}
        />
      </IntlProvider>
    </QueryClientProvider>,
  );
  return onOpenChange;
};

describe('ImportResourceDialog upload failure', () => {
  it('shows the duplicate release copy without the raw error code', () => {
    const onOpenChange = renderFailed({
      isRelease: true,
      errorMessage: RELEASE_ALREADY_INSTALLED_ERROR,
    });

    expect(screen.getByText('Release already exists')).toBeInTheDocument();
    expect(
      screen.getByText(
        'A release with the same name is already in your App list.',
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(RELEASE_ALREADY_INSTALLED_ERROR, { exact: false }),
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Ok, got it' }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('shows the release copy and the error for any other release failure', () => {
    renderFailed({
      isRelease: true,
      errorMessage: 'blink.ard is not a release archive',
    });

    expect(screen.getByText('This release is invalid')).toBeInTheDocument();
    expect(
      screen.getByText('blink.ard is not a release archive', { exact: false }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Ok, got it' }),
    ).toBeInTheDocument();
  });

  it('keeps the app copy for a failed app import', () => {
    renderFailed({ errorMessage: 'app.yaml is missing' });

    expect(screen.getByText('This App is invalid')).toBeInTheDocument();
    expect(
      screen.getByText('app.yaml is missing', { exact: false }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Go back to Apps' }),
    ).toBeInTheDocument();
  });
});
