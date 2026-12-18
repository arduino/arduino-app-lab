import { EIImpulse } from '@cloud-editor-mono/infrastructure';
import { describe, expect, it } from 'vitest';

import { isCompatibleEICategory } from './utils';

const impulse = (...postProcessingBlockTypes: string[]): EIImpulse => ({
  id: 1,
  name: 'impulse',
  inputBlocks: [],
  dspBlocks: [],
  learnBlocks: [],
  postProcessingBlocks: postProcessingBlockTypes.map((type, index) => ({
    id: index + 1,
    type,
    name: type,
    title: type,
    implementationVersion: 1,
  })),
  type: 'default',
});

const DETECTION_BRICKS = [
  'arduino:object_detection',
  'arduino:video_object_detection',
];
const TRACKING_BRICK = 'arduino:video_object_tracking';

describe('isCompatibleEICategory', () => {
  describe('object detection projects', () => {
    it.each(['object-tracking', 'sort-object-tracking'])(
      'offers a project with a %s block to the tracking brick',
      (blockType) => {
        const impulses = [impulse(), impulse(blockType)];

        expect(
          isCompatibleEICategory(TRACKING_BRICK, 'Object detection', impulses),
        ).toBe(true);
      },
    );

    it('keeps a project without object tracking away from the tracking brick', () => {
      expect(
        isCompatibleEICategory(TRACKING_BRICK, 'Object detection', [impulse()]),
      ).toBe(false);
      expect(isCompatibleEICategory(TRACKING_BRICK, 'Object detection')).toBe(
        false,
      );
    });

    it('reads an impulse that carries no post-processing blocks as one without tracking', () => {
      const { postProcessingBlocks: _omitted, ...withoutBlocks } = impulse();

      expect(
        isCompatibleEICategory(TRACKING_BRICK, 'Object detection', [
          withoutBlocks as EIImpulse,
        ]),
      ).toBe(false);
    });

    it.each(DETECTION_BRICKS)(
      'offers the project to %s with and without object tracking',
      (brick) => {
        expect(
          isCompatibleEICategory(brick, 'Object detection', [impulse()]),
        ).toBe(true);
        expect(
          isCompatibleEICategory(brick, 'Object detection', [
            impulse('object-tracking'),
          ]),
        ).toBe(true);
      },
    );
  });
});
