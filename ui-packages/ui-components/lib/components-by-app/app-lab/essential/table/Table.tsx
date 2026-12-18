import clsx from 'clsx';
import { forwardRef } from 'react';
import {
  composeRenderProps,
  Table as AriaTable,
  TableProps as AriaTableProps,
} from 'react-aria-components';

import styles from './table.module.scss';

export type { TableProps } from 'react-aria-components';

export const Table = forwardRef<
  HTMLDivElement | HTMLTableElement,
  AriaTableProps
>(({ className, ...props }, ref) => (
  <AriaTable
    {...props}
    ref={ref}
    className={composeRenderProps(className, (cls) =>
      clsx(styles['table'], cls),
    )}
  />
));

Table.displayName = 'Table';
