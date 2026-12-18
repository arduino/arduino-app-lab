import { ClearPressResponder } from '@react-aria/interactions';
import clsx from 'clsx';
import { ReactElement, ReactNode } from 'react';
import {
  MenuTrigger as AriaMenuTrigger,
  MenuTriggerProps as AriaMenuTriggerProps,
  PopoverProps,
} from 'react-aria-components';

import { Popover } from '../popover';
import styles from './menu.module.scss';

type MenuPopoverProps = Pick<
  PopoverProps,
  | 'placement'
  | 'offset'
  | 'crossOffset'
  | 'shouldFlip'
  | 'containerPadding'
  | 'maxHeight'
>;

export type MenuTriggerProps = Omit<AriaMenuTriggerProps, 'children'> &
  MenuPopoverProps & {
    children: [ReactElement, ReactElement];
    footer?: ReactNode;
    popoverClassName?: string;
  };

export const MenuTrigger = ({
  children: [trigger, menu],
  footer,
  popoverClassName,
  placement,
  offset,
  crossOffset,
  shouldFlip,
  containerPadding,
  maxHeight,
  ...props
}: MenuTriggerProps): ReactElement => (
  <ClearPressResponder>
    <AriaMenuTrigger {...props}>
      {trigger}
      <Popover
        className={clsx(styles['popover'], popoverClassName)}
        placement={placement}
        offset={offset ?? (props.trigger === 'contextMenu' ? undefined : 4)}
        crossOffset={crossOffset}
        shouldFlip={shouldFlip}
        containerPadding={containerPadding}
        maxHeight={maxHeight}
      >
        {menu}
        {footer}
      </Popover>
    </AriaMenuTrigger>
  </ClearPressResponder>
);
