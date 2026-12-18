// ----------------------------------------------------------------------
// IMPORTED FILE
//
// This code was imported from a external library to handle private
// dependencies required for the main application to run.
// ----------------------------------------------------------------------

import clsx from 'clsx';
import { type ComponentProps, ReactElement } from 'react';

import { Scrollable } from '../../scrollable';
import styles from './index.module.scss';

export type ModalContentProps = ComponentProps<'div'>;

export function ModalContent(props: ModalContentProps): ReactElement {
  const { children, className, ...rest } = props;

  return (
    <div className={clsx(styles.ModalContent, className)} {...rest}>
      {children}
    </div>
  );
}

export function ModalBody({
  children,
  className,
  ...rest
}: ComponentProps<'div'>): ReactElement {
  return (
    <Scrollable className={styles.ModalBody} maxHeight="auto">
      <div className={clsx(styles['ModalBody--inner'], className)} {...rest}>
        {children}
      </div>
    </Scrollable>
  );
}

export function ModalFooter({
  children,
  className,
  ...rest
}: ComponentProps<'div'>): ReactElement {
  return (
    <div className={clsx(styles['ModalContent--actions'], className)} {...rest}>
      {children}
    </div>
  );
}
