import { renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { useEditorFileMeta } from './useEditorFileMeta';

const camera = { id: 'arduino:camera', name: 'Camera', category: 'vision' };

describe('catalogue Brick tab metadata', () => {
  it('recognizes an available Brick before it is added to the app', () => {
    const { result } = renderHook(() =>
      useEditorFileMeta([camera.id], [], [], [camera]),
    );
    expect(result.current.get(camera.id)).toMatchObject({
      fileId: camera.id,
      fileName: 'Camera',
      fileExtension: 'brick',
    });
  });

  it('preserves existing metadata identity when the catalogue is refreshed', () => {
    const { result, rerender } = renderHook(
      ({ bricks }) => useEditorFileMeta([camera.id], [], [], bricks),
      { initialProps: { bricks: [camera] } },
    );
    const first = result.current.get(camera.id);
    rerender({ bricks: [{ ...camera }] });
    expect(result.current.get(camera.id)).toBe(first);
  });
});
