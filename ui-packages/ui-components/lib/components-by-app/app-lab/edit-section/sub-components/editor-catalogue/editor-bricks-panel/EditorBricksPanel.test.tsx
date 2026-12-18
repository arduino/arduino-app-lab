import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ComponentProps, ReactElement, useState } from 'react';
import { IntlProvider } from 'react-intl';
import { describe, expect, it, vi } from 'vitest';

import { EditorBricksPanel, EditorBricksPanelLogic } from './EditorBricksPanel';

const camera = {
  id: 'camera',
  name: 'Camera',
  description: 'Capture images',
  author: 'Arduino',
};
const custom = {
  id: 'custom',
  name: 'My Brick',
  description: 'Custom component',
  author: 'App',
};

const createState = (
  overrides: Partial<ReturnType<EditorBricksPanelLogic>> = {},
): ReturnType<EditorBricksPanelLogic> => ({
  searchBarProps: { placeholder: 'Search Bricks', onSearch: vi.fn() },
  query: '',
  added: [custom],
  available: [camera],
  isPending: false,
  isError: false,
  retry: vi.fn(),
  ...overrides,
});

const renderPanel = (
  state = createState(),
  props: Partial<ComponentProps<typeof EditorBricksPanel>> = {},
): ReturnType<typeof render> =>
  render(
    <IntlProvider locale="en">
      <EditorBricksPanel
        logic={(): ReturnType<EditorBricksPanelLogic> => state}
        onSelectBrick={vi.fn()}
        onAddBrick={vi.fn()}
        onRemoveBrick={vi.fn()}
        onCreateBrick={vi.fn()}
        {...props}
      />
    </IntlProvider>,
  );

describe('EditorBricksPanel', () => {
  it('shows loading without rendering stale rows', () => {
    renderPanel(createState({ isPending: true }));

    expect(
      screen.getByRole('status', { name: 'Loading Bricks' }),
    ).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Add Camera' })).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Added' })).toBeNull();
  });

  it('shows a search error and retries without rendering stale rows', async () => {
    const retry = vi.fn();
    renderPanel(createState({ isError: true, retry }));

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Bricks could not be loaded. Try again.',
    );
    expect(screen.queryByRole('button', { name: 'Add Camera' })).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(retry).toHaveBeenCalledOnce();
  });

  it('disables changes in read-only apps while keeping Brick details selectable', async () => {
    const onSelectBrick = vi.fn();
    renderPanel(createState(), { isReadOnly: true, onSelectBrick });

    for (const name of ['Add Camera', 'Remove My Brick', 'Create']) {
      expect(screen.getByRole('button', { name })).toBeDisabled();
    }
    await userEvent.click(
      screen.getByRole('button', { name: /^Camera Capture/ }),
    );
    expect(onSelectBrick).toHaveBeenCalledWith(camera);
  });

  it('disables Add offline only for a Brick that is not on the board', () => {
    const lora = {
      id: 'lora',
      name: 'LoRa',
      author: 'FieldNet',
      status: 'not-installed',
    };
    renderPanel(
      createState({ available: [{ ...camera, status: 'installed' }, lora] }),
      { isBoardOffline: true },
    );

    expect(screen.getByRole('button', { name: 'Add LoRa' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Add Camera' })).toBeEnabled();
    expect(
      screen.getByRole('button', { name: 'Remove My Brick' }),
    ).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Create' })).toBeEnabled();
  });

  it('disables only the pending Brick action', () => {
    renderPanel(createState(), { pendingBrickIds: ['camera'] });

    const addButton = screen.getByRole('button', { name: 'Add Camera' });
    expect(addButton).toBeDisabled();
    expect(addButton).toHaveAttribute('aria-busy', 'true');
    expect(addButton).toHaveTextContent('Adding…');
    expect(
      screen.getByRole('button', { name: 'Remove My Brick' }),
    ).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Create' })).toBeEnabled();
  });

  it('shows Downloading… while Add installs the Brick on the board', () => {
    renderPanel(createState(), { downloadingBrickIds: ['camera'] });

    const addButton = screen.getByRole('button', { name: 'Add Camera' });
    expect(addButton).toBeDisabled();
    expect(addButton).toHaveAttribute('aria-busy', 'true');
    expect(addButton).toHaveTextContent('Downloading…');
  });

  it('keeps Remove enabled and not busy while an added Brick is still pending', () => {
    renderPanel(createState(), { pendingBrickIds: ['custom'] });

    const removeButton = screen.getByRole('button', {
      name: 'Remove My Brick',
    });
    expect(removeButton).toBeEnabled();
    expect(removeButton).not.toHaveAttribute('aria-busy');
    expect(removeButton).toHaveTextContent('Remove');
  });

  it('moves selection and focus with the arrow keys and stops at the list boundaries', async () => {
    const microphone = {
      id: 'microphone',
      name: 'Microphone',
      description: 'Capture sound',
      author: 'Arduino',
    };
    const state = createState({ added: [], available: [camera, microphone] });
    const onSelectBrick = vi.fn();

    function KeyboardPanel(): ReactElement {
      const [selectedBrickId, setSelectedBrickId] = useState<
        string | undefined
      >(camera.id);
      return (
        <IntlProvider locale="en">
          <EditorBricksPanel
            logic={(): ReturnType<EditorBricksPanelLogic> => state}
            selectedBrickId={selectedBrickId}
            onSelectBrick={(brick): void => {
              onSelectBrick(brick);
              setSelectedBrickId(brick.id);
            }}
            onAddBrick={vi.fn()}
            onRemoveBrick={vi.fn()}
            onCreateBrick={vi.fn()}
          />
        </IntlProvider>
      );
    }

    render(<KeyboardPanel />);
    const cameraRow = screen.getByRole('button', { name: /^Camera Capture/ });
    const microphoneRow = screen.getByRole('button', {
      name: /^Microphone Capture/,
    });
    cameraRow.scrollIntoView = vi.fn();
    microphoneRow.scrollIntoView = vi.fn();
    await userEvent.click(cameraRow);
    onSelectBrick.mockClear();

    await userEvent.keyboard('{ArrowDown}');
    expect(microphoneRow).toHaveFocus();
    expect(onSelectBrick).toHaveBeenLastCalledWith(microphone);
    expect(microphoneRow.scrollIntoView).toHaveBeenCalledWith({
      block: 'nearest',
      behavior: 'smooth',
    });

    await userEvent.keyboard('{ArrowDown}');
    expect(microphoneRow).toHaveFocus();
    expect(onSelectBrick).toHaveBeenCalledTimes(1);

    await userEvent.keyboard('{ArrowUp}');
    expect(cameraRow).toHaveFocus();
    expect(onSelectBrick).toHaveBeenLastCalledWith(camera);

    await userEvent.keyboard('{ArrowUp}{ArrowRight}');
    expect(cameraRow).toHaveFocus();
    expect(onSelectBrick).toHaveBeenCalledTimes(2);
  });

  it('shows Added and Available and selects a brick without showing file actions', async () => {
    const onSelectBrick = vi.fn();
    const state = createState();
    render(
      <IntlProvider locale="en">
        <EditorBricksPanel
          logic={(): ReturnType<EditorBricksPanelLogic> => state}
          onSelectBrick={onSelectBrick}
          onAddBrick={vi.fn()}
          onRemoveBrick={vi.fn()}
          onCreateBrick={vi.fn()}
        />
      </IntlProvider>,
    );

    expect(screen.getByRole('searchbox')).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Added' })).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Available' })).toBeVisible();
    const addedRow = screen
      .getByRole('button', { name: /^My Brick Custom/ })
      .closest<HTMLElement>('[role="listitem"]');
    expect(addedRow).not.toBeNull();
    expect(within(addedRow!).getByText('Added')).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Add file' })).toBeNull();
    await userEvent.click(
      screen.getByRole('button', { name: /^Camera Capture/ }),
    );
    expect(onSelectBrick).toHaveBeenCalledWith(camera);
  });

  it('keeps focus in Search when results disappear and return', async () => {
    const state = createState();
    const onSelectBrick = vi.fn();
    const onCreateBrick = vi.fn();
    const view = (
      current: ReturnType<EditorBricksPanelLogic>,
    ): ReactElement => (
      <IntlProvider locale="en">
        <EditorBricksPanel
          logic={(): ReturnType<EditorBricksPanelLogic> => current}
          onSelectBrick={onSelectBrick}
          onAddBrick={vi.fn()}
          onRemoveBrick={vi.fn()}
          onCreateBrick={onCreateBrick}
        />
      </IntlProvider>
    );
    const { rerender } = render(view(state));
    const search = screen.getByRole('searchbox');
    await userEvent.click(search);

    rerender(view({ ...state, added: [], available: [], query: 'nothing' }));
    expect(screen.getByRole('status')).toHaveTextContent('nothing');
    expect(search).toHaveFocus();
    rerender(view(state));
    expect(search).toHaveFocus();
  });

  it('keeps the existing custom Brick creation action', async () => {
    const onCreateBrick = vi.fn();
    const state = createState();
    render(
      <IntlProvider locale="en">
        <EditorBricksPanel
          logic={(): ReturnType<EditorBricksPanelLogic> => state}
          onSelectBrick={vi.fn()}
          onAddBrick={vi.fn()}
          onRemoveBrick={vi.fn()}
          onCreateBrick={onCreateBrick}
        />
      </IntlProvider>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Create' }));
    expect(onCreateBrick).toHaveBeenCalledOnce();
  });
});

it('runs inline Add and Remove without selecting the Brick', async () => {
  const state = createState();
  const onAddBrick = vi.fn();
  const onRemoveBrick = vi.fn();
  const onSelectBrick = vi.fn();
  render(
    <IntlProvider locale="en">
      <EditorBricksPanel
        logic={(): ReturnType<EditorBricksPanelLogic> => state}
        onSelectBrick={onSelectBrick}
        onCreateBrick={vi.fn()}
        onAddBrick={onAddBrick}
        onRemoveBrick={onRemoveBrick}
      />
    </IntlProvider>,
  );
  await userEvent.click(screen.getByRole('button', { name: 'Add Camera' }));
  await userEvent.click(
    screen.getByRole('button', { name: 'Remove My Brick' }),
  );
  expect(onAddBrick).toHaveBeenCalledWith(camera);
  expect(onRemoveBrick).toHaveBeenCalledWith(custom);
  expect(onSelectBrick).not.toHaveBeenCalled();
});

it('makes Added and Available rows draggable into the editor', () => {
  const onBrickDragStart = vi.fn();
  const onBrickDragEnd = vi.fn();
  renderPanel(createState(), { onBrickDragStart, onBrickDragEnd });

  for (const brick of [custom, camera]) {
    const row = screen.getByRole('button', {
      name: new RegExp(`^${brick.name}`),
    });
    expect(row).toHaveAttribute('draggable', 'true');
    fireEvent.dragStart(row, { dataTransfer: { setData: vi.fn() } });
    expect(onBrickDragStart).toHaveBeenLastCalledWith(brick);
    fireEvent.dragEnd(row);
  }
  expect(onBrickDragEnd).toHaveBeenCalledTimes(2);
});

it('opens a Brick of Added and of Available on double-click', async () => {
  const onOpenBrick = vi.fn();
  renderPanel(createState(), { onOpenBrick });

  await userEvent.dblClick(screen.getByRole('button', { name: /^My Brick/ }));
  await userEvent.dblClick(screen.getByRole('button', { name: /^Camera/ }));
  expect(onOpenBrick.mock.calls).toEqual([[custom], [camera]]);
});
