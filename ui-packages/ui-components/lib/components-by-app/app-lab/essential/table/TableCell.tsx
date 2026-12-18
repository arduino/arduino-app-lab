import {
  Children,
  forwardRef,
  Fragment,
  isValidElement,
  ReactNode,
} from 'react';
import { Cell, CellProps, composeRenderProps } from 'react-aria-components';

import styles from './table.module.scss';

export interface TableCellProps extends CellProps {
  emptyValue?: ReactNode;
}

function hasContent(content: ReactNode): boolean {
  return Children.toArray(content).some((child) => {
    if (typeof child === 'string') return child.trim().length > 0;
    if (
      isValidElement<{ children?: ReactNode }>(child) &&
      child.type === Fragment
    ) {
      return hasContent(child.props.children);
    }
    return true;
  });
}

function isText(content: ReactNode): boolean {
  const children = Children.toArray(content);
  return (
    children.length > 0 &&
    children.every(
      (child) => typeof child === 'string' || typeof child === 'number',
    )
  );
}

function renderContent(content: ReactNode, emptyValue: ReactNode): ReactNode {
  const value = hasContent(content) ? content : emptyValue;
  if (isText(value)) {
    return <span className={styles['cell-text']}>{value}</span>;
  }
  return value;
}

export const TableCell = forwardRef<
  HTMLDivElement | HTMLTableCellElement,
  TableCellProps
>(({ children, emptyValue = '—', ...props }, ref) => (
  <Cell {...props} ref={ref}>
    {typeof children === 'function'
      ? composeRenderProps(
          children,
          (content: ReactNode): ReactNode => renderContent(content, emptyValue),
        )
      : renderContent(children, emptyValue)}
  </Cell>
));

TableCell.displayName = 'TableCell';
