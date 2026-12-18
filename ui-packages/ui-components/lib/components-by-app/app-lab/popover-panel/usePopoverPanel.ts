import { HTMLAttributes, useEffect } from 'react';
import { MoveResult, PlacementAxis, useOverlayPosition } from 'react-aria';
import { useRenderProps } from 'react-aria-components';

import { NullableRef } from '../../../common/react';
import { OpenPopoverPanelProps } from './PopoverPanel.type';
import { usePopoverPanelGeometry } from './usePopoverPanelGeometry';
import { usePopoverPanelDismissal } from './usePopoverPanelInteractions';

interface PopoverPanelView {
  dialogProps: HTMLAttributes<HTMLElement> & {
    'data-trigger'?: string;
    'data-placement'?: PlacementAxis;
  };
  portalContainer?: Element;
  moveProps: MoveResult['moveProps'];
  resizeProps: MoveResult['moveProps'];
  closePanel: () => void;
}

export function usePopoverPanel({
  panelRef,
  title,
  className,
  style,
  isOpen,
  onOpenChange,
  isKeyboardDismissDisabled,
  onContextMenu,
  trigger,
  triggerRef,
  maxHeight = 600,
  offset = 8,
  placement,
  containerPadding,
  crossOffset,
  shouldFlip,
  boundaryElement,
  scrollRef,
  getTargetRect,
  slot,
  shouldUpdatePosition = true,
  shouldCloseOnInteractOutside,
  UNSTABLE_portalContainer: portalContainer,
  'aria-label': ariaLabel,
  ...domProps
}: Omit<OpenPopoverPanelProps, 'status' | 'children'>): PopoverPanelView {
  const {
    hasPosition,
    style: geometryStyle,
    moveProps,
    resizeProps,
  } = usePopoverPanelGeometry(panelRef);
  const canUpdatePosition = shouldUpdatePosition && !hasPosition;
  const {
    overlayProps,
    placement: resolvedPlacement,
    updatePosition,
  } = useOverlayPosition({
    targetRef: triggerRef,
    overlayRef: panelRef,
    isOpen,
    offset,
    placement,
    maxHeight,
    containerPadding,
    crossOffset,
    shouldFlip,
    boundaryElement,
    scrollRef,
    getTargetRect,
    shouldUpdatePosition: canUpdatePosition,
    // Closing on anchor scroll would dismiss every panel in the same scroller.
    onClose: null,
  });
  useAnchorScroll(triggerRef, canUpdatePosition, updatePosition);

  const renderProps = useRenderProps({
    className,
    style,
    values: {
      trigger: trigger ?? null,
      placement: resolvedPlacement,
      isEntering: false,
      isExiting: false,
    },
  });
  const closePanel = usePopoverPanelDismissal({
    panelRef,
    triggerRef,
    onOpenChange,
    isKeyboardDismissDisabled,
    shouldCloseOnInteractOutside,
  });

  return {
    dialogProps: {
      ...domProps,
      'aria-label': ariaLabel ?? title,
      'data-trigger': trigger,
      'data-placement': resolvedPlacement ?? undefined,
      slot: slot ?? undefined,
      className: renderProps.className,
      style: { ...overlayProps.style, ...geometryStyle, ...renderProps.style },
      onContextMenu(event): void {
        event.stopPropagation();
        onContextMenu?.(event);
      },
    },
    portalContainer,
    moveProps,
    resizeProps,
    closePanel,
  };
}

function useAnchorScroll(
  triggerRef: NullableRef<Element>,
  canUpdatePosition: boolean,
  updatePosition: () => void,
): void {
  useEffect(() => {
    const anchor = triggerRef.current;
    const view = anchor?.ownerDocument.defaultView;
    if (!canUpdatePosition || !anchor || !view) return;

    let frame = 0;
    const onScroll = ({ target }: Event): void => {
      const affectsAnchor =
        target === view || (target instanceof Node && target.contains(anchor));
      if (!affectsAnchor || frame) return;

      frame = view.requestAnimationFrame(() => {
        frame = 0;
        updatePosition();
      });
    };
    view.addEventListener('scroll', onScroll, true);
    return () => {
      view.removeEventListener('scroll', onScroll, true);
      view.cancelAnimationFrame(frame);
    };
  }, [canUpdatePosition, triggerRef, updatePosition]);
}
