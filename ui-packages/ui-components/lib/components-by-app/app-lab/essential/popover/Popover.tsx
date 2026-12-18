import clsx from 'clsx';
import { forwardRef, ReactNode } from 'react';
import {
  composeRenderProps,
  OverlayArrow,
  Popover as AriaPopover,
  PopoverProps as AriaPopoverProps,
} from 'react-aria-components';

import styles from './popover.module.scss';

export interface PopoverProps extends Omit<AriaPopoverProps, 'children'> {
  children?: ReactNode;
  showArrow?: boolean;
}

export const Popover = forwardRef<HTMLElement, PopoverProps>(
  (
    { children, showArrow = false, className, onContextMenu, ...props },
    ref,
  ) => (
    <AriaPopover
      {...props}
      ref={ref}
      onContextMenu={(e): void => {
        e.stopPropagation();
        onContextMenu?.(e);
      }}
      className={composeRenderProps(className, (cls) =>
        clsx(styles['popover'], cls),
      )}
    >
      {showArrow && (
        <OverlayArrow className={styles['arrow']}>
          <svg width={12} height={6} viewBox="0 0 12 6" aria-hidden="true">
            <path d="M0 0 L6 6 L12 0 Z" />
          </svg>
        </OverlayArrow>
      )}
      {children}
    </AriaPopover>
  ),
);

Popover.displayName = 'Popover';
