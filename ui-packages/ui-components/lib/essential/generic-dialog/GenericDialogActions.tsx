import clsx from 'clsx';
import { ReactElement } from 'react';

import styles from './generic-dialog.module.scss';

export interface GenericDialogActionsProps {
  children: ReactElement;
  classes?: {
    container?: string;
  };
}

export const GenericDialogActions: React.FC<GenericDialogActionsProps> = ({
  children,
  classes,
}: GenericDialogActionsProps): ReactElement => (
  <div className={clsx(styles['dialog-actions'], classes?.container)}>
    {children}
  </div>
);
