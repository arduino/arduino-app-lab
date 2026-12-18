import { DragEvent } from 'react';

interface BrickDragProps {
  draggable: boolean;
  onDragStart?: (e: DragEvent<Element>) => void;
  onDragEnd?: () => void;
}

export const getBrickDragProps = <B extends { id?: string }>(
  brick: B | undefined,
  onDragStart: ((brick: B) => void) | undefined,
  onDragEnd: (() => void) | undefined,
): BrickDragProps => ({
  draggable: !!onDragStart,
  onDragStart: onDragStart
    ? (e): void => {
        if (!brick?.id) {
          e.preventDefault();
          return;
        }
        e.dataTransfer.effectAllowed = 'copyMove';
        // WebKit starts no drag without data, and some builds start none for a
        // custom type alone. The text is empty so that a drop inserts nothing;
        // the drop target reads the Brick from its own state.
        e.dataTransfer.setData('text/plain', '');
        onDragStart(brick);
      }
    : undefined,
  onDragEnd,
});
