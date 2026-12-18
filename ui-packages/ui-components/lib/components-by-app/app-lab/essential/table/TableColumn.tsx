import { forwardRef, useContext, useId } from 'react';
import {
  Column,
  ColumnProps,
  composeRenderProps,
  VisuallyHidden,
} from 'react-aria-components';

import {
  TableActionsWidthContext,
  TableFixedPinnedColumnsContext,
} from './tableLayoutContext';

const PINNED_FILL_WIDTH = '1fr';
const PINNED_MIN_WIDTH = 240;
const ACTIONS_INITIAL_WIDTH = 240;

export interface TableColumnProps extends ColumnProps {
  hideLabel?: boolean;
  isPinned?: boolean;
  isActions?: boolean;
}

export const TableColumn = forwardRef<
  HTMLDivElement | HTMLTableCellElement,
  TableColumnProps
>(
  (
    { hideLabel = false, isPinned, isActions, children, textValue, ...props },
    ref,
  ) => {
    const columnId = useId();
    const measuredActionsWidth = useContext(TableActionsWidthContext);
    const fixedPinnedColumns = useContext(TableFixedPinnedColumnsContext);
    const hasNoWidth =
      props.width === undefined && props.defaultWidth === undefined;
    const hasPinnedDefault = isPinned && hasNoWidth;
    const fillsSpace = hasPinnedDefault && !fixedPinnedColumns.has(columnId);
    const fitsContent = isActions && !isPinned && hasNoWidth;
    const width = fillsSpace
      ? PINNED_FILL_WIDTH
      : hasPinnedDefault
      ? PINNED_MIN_WIDTH
      : fitsContent
      ? measuredActionsWidth ?? ACTIONS_INITIAL_WIDTH
      : props.width;
    const minWidth =
      props.minWidth ?? (hasPinnedDefault ? PINNED_MIN_WIDTH : undefined);

    return (
      <Column
        {...props}
        ref={ref}
        width={width}
        minWidth={minWidth}
        data-table-column-pinned={isPinned || undefined}
        data-table-column-pinned-default={
          hasPinnedDefault ? columnId : undefined
        }
        data-table-column-actions={isActions || undefined}
        data-table-column-fit-content={fitsContent || undefined}
        data-table-column-min-width={minWidth ?? 75}
        data-table-column-fixed={
          isFixedWidth(width ?? props.defaultWidth) || undefined
        }
        textValue={
          textValue ?? (typeof children === 'string' ? children : undefined)
        }
      >
        {hideLabel
          ? composeRenderProps(children, (label) => (
              <VisuallyHidden>{label}</VisuallyHidden>
            ))
          : children}
      </Column>
    );
  },
);

TableColumn.displayName = 'TableColumn';

function isFixedWidth(width: ColumnProps['width']): boolean {
  if (typeof width === 'number') return true;
  return Boolean(width?.endsWith('%'));
}
