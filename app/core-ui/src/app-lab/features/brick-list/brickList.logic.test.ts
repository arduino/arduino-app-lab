import { BrickListItem } from '@cloud-editor-mono/infrastructure';
import { describe, expect, it, vi } from 'vitest';

vi.mock(
  '@cloud-editor-mono/domain/src/services/services-by-app/app-lab',
  () => ({
    getBricks: vi.fn(),
    isBrickVersionsAvailable: vi.fn(),
  }),
);

import { pickSelectedBrick } from './brickList.logic';

const brick = (id: string, name: string): BrickListItem =>
  ({ id, name } as BrickListItem);

const camera = brick('arduino:camera', 'Camera');
const light = brick('ambient_labs:ambient_light', 'Ambient light');
const mqtt = brick('arduino:mqtt', 'MQTT');
const bricks = [camera, light, mqtt];

describe('pickSelectedBrick', () => {
  it('returns null with no Bricks', () => {
    expect(pickSelectedBrick([], [], 'arduino:camera')).toBeNull();
  });

  it('selects the requested Brick when the list shows it', () => {
    expect(pickSelectedBrick(bricks, [camera, mqtt], 'arduino:mqtt')).toBe(
      mqtt,
    );
  });

  it('selects the first visible Brick when a filter hides the requested one', () => {
    expect(
      pickSelectedBrick(bricks, [mqtt, camera], 'ambient_labs:ambient_light'),
    ).toBe(mqtt);
  });

  it('selects the first visible Brick when a filter hides the default one', () => {
    expect(pickSelectedBrick(bricks, [mqtt], undefined)).toBe(mqtt);
  });

  it('defaults to the first Brick A–Z with no request', () => {
    expect(pickSelectedBrick(bricks, bricks, undefined)).toBe(light);
  });

  it('keeps the requested Brick when nothing matches the search', () => {
    expect(pickSelectedBrick(bricks, [], 'arduino:camera')).toBe(camera);
  });

  it('falls back to the first Brick A–Z for an unknown id', () => {
    expect(pickSelectedBrick(bricks, bricks, 'arduino:unknown')).toBe(light);
  });
});
