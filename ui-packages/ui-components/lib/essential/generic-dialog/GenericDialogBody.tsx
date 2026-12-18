import clsx from 'clsx';
import { ReactElement } from 'react';

import styles from './generic-dialog.module.scss';

export interface GenericDialogBodyProps {
  children: ReactElement;
  classes?: {
    container?: string;
  };
}

export const GenericDialogBody: React.FC<GenericDialogBodyProps> = ({
  children,
  classes,
}: GenericDialogBodyProps): ReactElement => (
  <div className={clsx(styles['dialog-body'], classes?.['container'])}>
    {children}
  </div>
);
