import { AppBrickListItem } from '@cloud-editor-mono/infrastructure';
import { describe, expect, it, vi } from 'vitest';

import { toEditorAppBrickActions } from './appBrickActions';

const camera: AppBrickListItem = { id: 'arduino:camera', author: 'Arduino' };
const custom: AppBrickListItem = { id: 'snack_counter', author: 'App' };

const create = (
  overrides: Partial<Parameters<typeof toEditorAppBrickActions>[0]> = {},
): ReturnType<typeof toEditorAppBrickActions> =>
  toEditorAppBrickActions({
    appName: 'Snack Sorter',
    appBricks: [camera, custom],
    isReadOnly: false,
    pendingBrickIds: [],
    downloadingBrickIds: [],
    addBrick: vi.fn(),
    openDeleteAppBrickDialog: vi.fn(),
    ...overrides,
  });

describe('toEditorAppBrickActions', () => {
  it('gives no actions until the App and its Bricks load', () => {
    expect(create({ appBricks: undefined })).toBeUndefined();
    expect(create({ appName: undefined })).toBeUndefined();
  });

  it('marks a Brick of the App as added and another as not added', () => {
    const actions = create({ pendingBrickIds: ['arduino:db'] });

    expect(actions?.getBrickState('arduino:camera')).toEqual({
      isAdded: true,
      isPending: false,
      isDownloading: false,
    });
    expect(actions?.getBrickState('arduino:db')).toEqual({
      isAdded: false,
      isPending: true,
      isDownloading: false,
    });
  });

  it('marks a Brick that Add installs first as downloading and pending', () => {
    const actions = create({ downloadingBrickIds: ['greenlab:plant'] });

    expect(actions?.getBrickState('greenlab:plant')).toEqual({
      isAdded: false,
      isPending: true,
      isDownloading: true,
    });
  });

  it('gives no state for a custom Brick of the App', () => {
    expect(create()?.getBrickState('snack_counter')).toBeUndefined();
  });

  it('adds a Brick through addBrick', () => {
    const addBrick = vi.fn();
    create({ addBrick })?.addBrick('arduino:db');

    expect(addBrick).toHaveBeenCalledWith('arduino:db');
  });

  it('opens the delete dialog with the App Brick on remove', () => {
    const openDeleteAppBrickDialog = vi.fn();
    const actions = create({ openDeleteAppBrickDialog });

    actions?.removeBrick('arduino:camera');
    actions?.removeBrick('arduino:not_in_app');

    expect(openDeleteAppBrickDialog).toHaveBeenCalledTimes(1);
    expect(openDeleteAppBrickDialog).toHaveBeenCalledWith(camera);
  });
});
