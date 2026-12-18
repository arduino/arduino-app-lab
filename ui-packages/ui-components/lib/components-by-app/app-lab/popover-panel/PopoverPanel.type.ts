import { HTMLAttributes, ReactNode } from 'react';

import { NullableRef } from '../../../common/react';
import { PopoverProps } from '../essential/popover';

export interface PopoverPanelProps
  extends Omit<HTMLAttributes<HTMLElement>, 'className' | 'slot' | 'style'>,
    Pick<
      PopoverProps,
      | 'boundaryElement'
      | 'className'
      | 'containerPadding'
      | 'crossOffset'
      | 'getTargetRect'
      | 'isKeyboardDismissDisabled'
      | 'maxHeight'
      | 'offset'
      | 'placement'
      | 'scrollRef'
      | 'shouldCloseOnInteractOutside'
      | 'shouldFlip'
      | 'shouldUpdatePosition'
      | 'slot'
      | 'style'
      | 'trigger'
      | 'triggerRef'
      | 'UNSTABLE_portalContainer'
    > {
  title: string;
  status?: ReactNode;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}

export interface OpenPopoverPanelProps
  extends Omit<PopoverPanelProps, 'triggerRef'> {
  panelRef: NullableRef<HTMLElement>;
  triggerRef: NullableRef<Element>;
}
