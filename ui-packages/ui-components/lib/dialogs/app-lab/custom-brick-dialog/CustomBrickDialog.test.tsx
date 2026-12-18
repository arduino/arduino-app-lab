import { act, fireEvent, render, screen } from '@testing-library/react';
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

import { AppBrickListItem } from '@cloud-editor-mono/infrastructure';

import { CustomBrickDialog } from './CustomBrickDialog';

const renamedBrick = {
  id: 'im_connector',
  name: 'IM Connector',
} as AppBrickListItem;

const renderDialog = (isRename = false): ReturnType<typeof vi.fn> => {
  const confirmAction = vi.fn().mockResolvedValue(true);
  render(
    <IntlProvider locale="en">
      <CustomBrickDialog
        logic={(): ReturnType<
          Parameters<typeof CustomBrickDialog>[0]['logic']
        > => ({
          open: true,
          confirmAction,
          onOpenChange: vi.fn(),
          isRename,
          brick: isRename ? renamedBrick : undefined,
        })}
      />
    </IntlProvider>,
  );
  return confirmAction;
};

const pressEnter = async (): Promise<void> => {
  await act(async () => {
    fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Enter' });
  });
};

describe('CustomBrickDialog', () => {
  it('rejects a name made only of spaces', async () => {
    const confirmAction = renderDialog();
    fireEvent.change(screen.getByRole('textbox'), { target: { value: '   ' } });

    await pressEnter();
    expect(confirmAction).not.toHaveBeenCalled();
  });

  it('sends the trimmed name', async () => {
    const confirmAction = renderDialog();
    fireEvent.change(screen.getByRole('textbox'), {
      target: { value: '  my brick  ' },
    });

    await pressEnter();
    expect(confirmAction).toHaveBeenCalledWith('my brick', undefined);
  });

  it('sends a created name with each run of spaces as one space', async () => {
    const confirmAction = renderDialog();
    fireEvent.change(screen.getByRole('textbox'), {
      target: { value: 'my  new \t brick' },
    });

    await pressEnter();
    expect(confirmAction).toHaveBeenCalledWith('my new brick', undefined);
  });

  it('sends a renamed name with each run of spaces as one space', async () => {
    const confirmAction = renderDialog(true);
    fireEvent.change(screen.getByRole('textbox'), {
      target: { value: 'Review  Renamed 4' },
    });

    await pressEnter();
    expect(confirmAction).toHaveBeenCalledWith(
      'Review Renamed 4',
      'im_connector',
    );
  });

  it('shows the create texts', () => {
    renderDialog();

    expect(screen.getByText('Create a custom Brick')).toBeInTheDocument();
    expect(screen.getByText('Name your Brick')).toBeInTheDocument();
  });

  it('shows the rename texts and the new ID', () => {
    renderDialog(true);
    fireEvent.change(screen.getByRole('textbox'), {
      target: { value: 'IM Connector v2' },
    });

    expect(screen.getByText('Rename custom Brick')).toBeInTheDocument();
    expect(
      screen.getByText(
        'App Lab renames the Brick folder and updates its ID. Update the imports in main.py to the new ID, or the App stops working.',
      ),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Brick name')).toBeInTheDocument();
    expect(screen.getByText('im_connector_v2').parentElement).toHaveTextContent(
      /^New ID: im_connector_v2$/,
    );
  });
});
