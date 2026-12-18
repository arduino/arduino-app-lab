import clsx from 'clsx';
import { forwardRef, useCallback, useMemo, useState } from 'react';
import {
  ResizableTableContainer,
  ResizableTableContainerProps,
} from 'react-aria-components';
import { flushSync } from 'react-dom';

import { useMergeRefs } from '../../../../common/hooks/useMergeRefs';
import styles from './table.module.scss';
import {
  TableActionsWidthContext,
  TableFixedPinnedColumnsContext,
} from './tableLayoutContext';
import { useTableLayout } from './useTableLayout';

export type { ResizableTableContainerProps as TableContainerProps } from 'react-aria-components';

export const TableContainer = forwardRef<
  HTMLDivElement,
  ResizableTableContainerProps
>(({ className, ...props }, ref) => {
  const [actionsWidth, setActionsWidth] = useState<number>();
  // The layout hook measures in an animation frame, before that frame paints.
  // A normal state update would render after the paint, so a wider actions
  // cell would overflow the table, and show a scrollbar, for one frame.
  const onActionsWidth = useCallback(
    (width: number) => flushSync(() => setActionsWidth(width)),
    [],
  );
  // A string, so an unchanged list does not re-render the columns.
  const [fixedPinnedIds, setFixedPinnedIds] = useState('');
  const onFixedPinnedColumns = useCallback(
    (ids: readonly string[]) => setFixedPinnedIds(ids.join(' ')),
    [],
  );
  const fixedPinnedColumns = useMemo(
    () => new Set(fixedPinnedIds.split(' ').filter(Boolean)),
    [fixedPinnedIds],
  );
  const containerRef = useTableLayout(onActionsWidth, onFixedPinnedColumns);
  const refs = useMemo(() => [containerRef, ref], [containerRef, ref]);
  const mergedRef = useMergeRefs(refs);

  return (
    <TableActionsWidthContext.Provider value={actionsWidth}>
      <TableFixedPinnedColumnsContext.Provider value={fixedPinnedColumns}>
        <ResizableTableContainer
          {...props}
          ref={mergedRef}
          className={clsx(styles['scroll-container'], className)}
        />
      </TableFixedPinnedColumnsContext.Provider>
    </TableActionsWidthContext.Provider>
  );
});

TableContainer.displayName = 'TableContainer';
