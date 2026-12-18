import { useCallback, useEffect, useRef } from 'react';
import { useInteractOutside } from 'react-aria';
import { PopoverContext, useSlottedContext } from 'react-aria-components';
import { useLatest } from 'react-use';

import { NullableRef } from '../../../common/react';
import { PopoverProps } from '../essential/popover';

const panelTriggerRefs = new Set<NullableRef<Element>>();

type TriggerOptions = Pick<PopoverProps, 'slot' | 'trigger' | 'triggerRef'> & {
  id?: string;
};

interface PanelTrigger {
  id?: string;
  trigger?: string;
  triggerRef: NullableRef<Element>;
}

export function usePopoverPanelTrigger({
  id,
  slot,
  trigger,
  triggerRef: explicitTriggerRef,
}: TriggerOptions): PanelTrigger {
  const emptyTriggerRef = useRef<Element>(null);
  const context = useSlottedContext(PopoverContext, slot);
  const triggerRef =
    explicitTriggerRef ?? context?.triggerRef ?? emptyTriggerRef;

  useEffect(() => {
    // Closed panels' triggers must also preserve the other open panels.
    panelTriggerRefs.add(triggerRef);
    return (): void => {
      panelTriggerRefs.delete(triggerRef);
    };
  }, [triggerRef]);

  return {
    id: context?.id ?? id,
    trigger: trigger ?? context?.trigger,
    triggerRef,
  };
}

interface DismissalOptions
  extends Pick<
    PopoverProps,
    'isKeyboardDismissDisabled' | 'shouldCloseOnInteractOutside'
  > {
  panelRef: NullableRef<HTMLElement>;
  triggerRef: NullableRef<Element>;
  onOpenChange: (isOpen: boolean) => void;
}

export function usePopoverPanelDismissal({
  panelRef,
  triggerRef,
  onOpenChange,
  isKeyboardDismissDisabled,
  shouldCloseOnInteractOutside,
}: DismissalOptions): () => void {
  // A re-run of the effect below would move focus back into this panel.
  const latestOnOpenChange = useLatest(onOpenChange);
  const dismissWithEscape = useLatest(!isKeyboardDismissDisabled);

  const closePanel = useCallback((): void => {
    const panel = panelRef.current;
    const anchor = triggerRef.current;
    const returnFocus =
      anchor instanceof HTMLElement &&
      panel?.contains(panel.ownerDocument.activeElement);
    if (returnFocus) {
      anchor.focus({ preventScroll: true });
    }
    latestOnOpenChange.current(false);
  }, [latestOnOpenChange, panelRef, triggerRef]);

  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) {
      return;
    }
    const { ownerDocument } = panel;
    if (!panel.contains(ownerDocument.activeElement)) {
      panel.focus({ preventScroll: true });
    }

    const onEscape = (event: KeyboardEvent): void => {
      const shouldHandleEscape =
        event.key === 'Escape' &&
        !event.defaultPrevented &&
        !event.isComposing &&
        dismissWithEscape.current &&
        event.target instanceof Element &&
        // A panel portalled into this one must close alone.
        event.target.closest('[data-popover-panel]') === panel;
      if (!shouldHandleEscape) {
        return;
      }

      event.preventDefault();
      closePanel();
    };
    ownerDocument.addEventListener('keydown', onEscape);
    return () => {
      ownerDocument.removeEventListener('keydown', onEscape);
    };
  }, [closePanel, dismissWithEscape, panelRef]);

  useInteractOutside({
    ref: panelRef,
    onInteractOutside(event): void {
      const target = event.target;
      if (!(target instanceof Element)) {
        return;
      }
      const isPanelTrigger = Array.from(panelTriggerRefs).some((ref) =>
        ref.current?.contains(target),
      );
      if (
        isPanelTrigger ||
        target.closest('[data-popover-panel], [data-trigger]')
      ) {
        return;
      }
      if (shouldCloseOnInteractOutside?.(target) === false) {
        return;
      }
      onOpenChange(false);
    },
  });

  return closePanel;
}
