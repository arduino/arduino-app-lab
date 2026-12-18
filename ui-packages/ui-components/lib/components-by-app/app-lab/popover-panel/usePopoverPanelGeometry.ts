import { CSSProperties, useLayoutEffect, useRef, useState } from 'react';
import { MoveMoveEvent, MoveResult, useMove } from 'react-aria';

import { NullableRef } from '../../../common/react';

interface Position {
  left: number;
  top: number;
}

interface Size {
  width: number;
  height: number;
}

interface Bounds extends Position, Size {}

const EDGE_GAP = 8;
const MIN_SIZE: Size = { width: 280, height: 180 };
const MAX_SIZE: Size = { width: 600, height: 600 };
const KEYBOARD_STEP = 8;
const KEYBOARD_SHIFT_STEP = 32;

interface PanelGeometry {
  style: CSSProperties;
  hasPosition: boolean;
  moveProps: MoveResult['moveProps'];
  resizeProps: MoveResult['moveProps'];
}

export function usePopoverPanelGeometry(
  panelRef: NullableRef<HTMLElement>,
): PanelGeometry {
  const [position, setPosition] = useState<Position>();
  const [size, setSize] = useState<Size>();
  const interactionBounds = useRef<Bounds | undefined>(undefined);

  const captureBounds = (): void => {
    interactionBounds.current = measurePanel(panelRef.current);
  };

  const { moveProps } = useMove({
    onMoveStart: captureBounds,
    onMove(event): void {
      const bounds = interactionBounds.current;
      if (!bounds) return;

      const { x, y } = moveDelta(event);
      const next = fitInViewport({
        ...bounds,
        left: bounds.left + x,
        top: bounds.top + y,
      });
      interactionBounds.current = next;
      setPosition({ left: next.left, top: next.top });
    },
  });

  const { moveProps: resizeProps } = useMove({
    onMoveStart: captureBounds,
    onMove(event): void {
      const bounds = interactionBounds.current;
      if (!bounds) return;

      const { x, y } = moveDelta(event);
      const available = availableSize(bounds);
      const next = {
        ...bounds,
        width: clamp(bounds.width + x, MIN_SIZE.width, available.width),
        height: clamp(bounds.height + y, MIN_SIZE.height, available.height),
      };
      interactionBounds.current = next;
      setPosition({ left: next.left, top: next.top });
      setSize({ width: next.width, height: next.height });
    },
  });

  useLayoutEffect(() => {
    const fitPanel = (): void => {
      const bounds = measurePanel(panelRef.current);
      if (!bounds) return;
      const hasSize = bounds.width > 0 && bounds.height > 0;
      if (!hasSize) return;

      const next = fitInViewport(bounds);
      const needsFitting =
        next.left !== bounds.left ||
        next.top !== bounds.top ||
        next.width !== bounds.width ||
        next.height !== bounds.height;
      setPosition((current) => {
        const keepAnchoring = !needsFitting && !current;
        if (keepAnchoring) return current;
        // A larger viewport can relax size limits even when the bounds still fit.
        return { left: next.left, top: next.top };
      });
      setSize((current) => {
        if (!current) return current;
        return { width: next.width, height: next.height };
      });
    };

    const frame = requestAnimationFrame(fitPanel);
    window.addEventListener('resize', fitPanel);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', fitPanel);
    };
  }, [panelRef]);

  const positionStyle: CSSProperties = position
    ? {
        position: 'fixed',
        bottom: 'auto',
        right: 'auto',
        ...position,
        ...maximumSize(position),
      }
    : {};

  return {
    style: { ...positionStyle, ...size },
    hasPosition: Boolean(position),
    moveProps,
    resizeProps,
  };
}

function moveDelta({ deltaX, deltaY, pointerType, shiftKey }: MoveMoveEvent): {
  x: number;
  y: number;
} {
  if (pointerType !== 'keyboard') return { x: deltaX, y: deltaY };

  const step = shiftKey ? KEYBOARD_SHIFT_STEP : KEYBOARD_STEP;
  return { x: deltaX * step, y: deltaY * step };
}

function measurePanel(panel: HTMLElement | null): Bounds | undefined {
  if (!panel) return undefined;
  const { left, top, width, height } = panel.getBoundingClientRect();
  return { left, top, width, height };
}

function maximumSize(position: Position): CSSProperties {
  const { width, height } = availableSize(position);
  return { maxWidth: width, maxHeight: height };
}

function availableSize({ left, top }: Position): Size {
  return {
    width: Math.max(
      0,
      Math.min(MAX_SIZE.width, window.innerWidth - left - EDGE_GAP),
    ),
    height: Math.max(
      0,
      Math.min(MAX_SIZE.height, window.innerHeight - top - EDGE_GAP),
    ),
  };
}

function fitInViewport(bounds: Bounds): Bounds {
  const width = Math.min(
    bounds.width,
    MAX_SIZE.width,
    window.innerWidth - EDGE_GAP * 2,
  );
  const height = Math.min(
    bounds.height,
    MAX_SIZE.height,
    window.innerHeight - EDGE_GAP * 2,
  );
  return {
    width,
    height,
    left: clamp(bounds.left, EDGE_GAP, window.innerWidth - width - EDGE_GAP),
    top: clamp(bounds.top, EDGE_GAP, window.innerHeight - height - EDGE_GAP),
  };
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.max(Math.min(minimum, maximum), Math.min(value, maximum));
}
