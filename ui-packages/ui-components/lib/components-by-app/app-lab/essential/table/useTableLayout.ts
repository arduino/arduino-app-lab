import { useLayoutEffect, useRef } from 'react';

import { NullableRef } from '../../../../common/react';

interface ColumnMeasurements {
  isPinned: boolean;
  isActions: boolean;
  width: number;
  minimumWidth: number;
}

interface InitialScrollTracking {
  applyInitialPosition: (hasActions: boolean) => void;
  disconnect: VoidFunction;
}

const INTERACTION_EVENTS = [
  'pointerdown',
  'wheel',
  'touchstart',
  'keydown',
  'focusin',
];

export function useTableLayout(
  onActionsWidth: (width: number) => void,
  onFixedPinnedColumns: (ids: readonly string[]) => void,
): NullableRef<HTMLDivElement> {
  const containerRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const initialScroll = trackInitialScroll(container);
    const stopObserving = observeTableLayout(
      container,
      initialScroll.applyInitialPosition,
      onActionsWidth,
      onFixedPinnedColumns,
    );
    return () => {
      stopObserving();
      initialScroll.disconnect();
    };
  }, [onActionsWidth, onFixedPinnedColumns]);

  return containerRef;
}

function observeTableLayout(
  container: HTMLDivElement,
  applyInitialScroll: InitialScrollTracking['applyInitialPosition'],
  onActionsWidth: (width: number) => void,
  onFixedPinnedColumns: (ids: readonly string[]) => void,
): VoidFunction {
  let pendingFrame = 0;
  const observedElements = new Set<Element>();
  const scheduleUpdate = (): void => {
    cancelAnimationFrame(pendingFrame);
    pendingFrame = requestAnimationFrame(updateLayout);
  };
  const resizeObserver = new ResizeObserver(scheduleUpdate);
  const mutationObserver = new MutationObserver(scheduleUpdate);

  function updateLayout(): void {
    const table = container.querySelector<HTMLTableElement>(':scope > table');
    if (!table) return;

    const headers = Array.from(
      table.querySelectorAll<HTMLTableCellElement>(
        'thead > tr:last-child > th',
      ),
    );
    if (!headers.length) return;

    onFixedPinnedColumns(getLaterPinnedDefaults(headers));
    const columns = measureColumns(headers, container.clientWidth);
    const actionsIndex = columns.findIndex((column) => column.isActions);
    const hasActions = actionsIndex !== -1;
    const actionsWidth = measureActionsWidth(table, headers, actionsIndex);
    if (actionsWidth) {
      columns[actionsIndex].minimumWidth = actionsWidth;
      onActionsWidth(actionsWidth);
    }
    const borderWidth = container.offsetWidth - container.clientWidth;
    const minimumWidth = getMinimumTableWidth(columns, borderWidth);
    const pinnedOffsets = getPinnedColumnOffsets(columns);

    container.style.setProperty('--table-min-width', `${minimumWidth}px`);
    applyColumnRoles(table, pinnedOffsets, actionsIndex);
    updateResizeObserverTargets(resizeObserver, observedElements, [
      container,
      table,
      ...headers,
    ]);
    applyInitialScroll(hasActions);
    updateScrolledState(container);
  }

  mutationObserver.observe(container, {
    childList: true,
    characterData: true,
    subtree: true,
    attributes: true,
    attributeFilter: [
      'data-table-column-pinned',
      'data-table-column-pinned-default',
      'data-table-column-actions',
      'data-table-column-min-width',
      'data-table-column-fixed',
    ],
  });
  scheduleUpdate();

  return () => {
    cancelAnimationFrame(pendingFrame);
    resizeObserver.disconnect();
    mutationObserver.disconnect();
  };
}

// Only the first pinned column without a width fills the free space; the
// ones after it keep their minimum.
function getLaterPinnedDefaults(
  headers: readonly HTMLTableCellElement[],
): string[] {
  return headers
    .map((header) => header.dataset.tableColumnPinnedDefault)
    .filter((id): id is string => Boolean(id))
    .slice(1);
}

function trackInitialScroll(container: HTMLDivElement): InitialScrollTracking {
  const scrollState = { hasUserInteracted: false, lastAutomaticPosition: 0 };
  const markUserInteraction = (): void => {
    scrollState.hasUserInteracted = true;
  };
  const handleScroll = (): void => {
    updateScrolledState(container);
    const distanceFromAutomaticPosition = Math.abs(
      container.scrollLeft - scrollState.lastAutomaticPosition,
    );
    if (distanceFromAutomaticPosition > 1) markUserInteraction();
  };

  INTERACTION_EVENTS.forEach((event) =>
    container.addEventListener(event, markUserInteraction, { passive: true }),
  );
  container.addEventListener('scroll', handleScroll, { passive: true });

  return {
    applyInitialPosition: (hasActions): void => {
      if (scrollState.hasUserInteracted) return;
      container.scrollLeft = getInitialScrollPosition(container, hasActions);
      scrollState.lastAutomaticPosition = container.scrollLeft;
    },
    disconnect: (): void => {
      container.removeEventListener('scroll', handleScroll);
      INTERACTION_EVENTS.forEach((event) =>
        container.removeEventListener(event, markUserInteraction),
      );
    },
  };
}

function measureActionsWidth(
  table: HTMLTableElement,
  headers: readonly HTMLTableCellElement[],
  actionsIndex: number,
): number | undefined {
  const header = headers[actionsIndex];
  if (!header?.hasAttribute('data-table-column-fit-content')) return undefined;
  const rows = table.querySelectorAll<HTMLTableRowElement>(
    ':scope > tbody:not([data-empty]) > tr',
  );
  const cells = Array.from(rows, (row) => row.cells[actionsIndex]).filter(
    Boolean,
  );
  const widest = Math.max(
    getContentWidth(header),
    ...cells.map(getContentWidth),
  );
  return widest > 0 ? Math.ceil(widest) : undefined;
}

function getContentWidth(cell: HTMLTableCellElement): number {
  let left = Infinity;
  let right = -Infinity;
  cell.childNodes.forEach((node) => {
    const rect = measureNode(node);
    if (!rect?.width) return;
    left = Math.min(left, rect.left);
    right = Math.max(right, rect.right);
  });
  if (right <= left) return 0;
  const { paddingInlineStart, paddingInlineEnd } = getComputedStyle(cell);
  return (
    right -
    left +
    (parseFloat(paddingInlineStart) || 0) +
    (parseFloat(paddingInlineEnd) || 0)
  );
}

// A child's own box, not the union of its descendants: a button can hold
// a span wider than itself. A block-level child (a block span, a flex
// wrapper, a flex button) stretches to the cell, so it is measured at
// max-content instead of at the cell's current width.
function measureNode(node: Node): DOMRect | undefined {
  if (node instanceof HTMLElement && !isInlineLevel(node)) {
    const previousWidth = node.style.width;
    node.style.width = 'max-content';
    const rect = node.getBoundingClientRect();
    node.style.width = previousWidth;
    return rect;
  }
  if (node instanceof Element) {
    return node.getBoundingClientRect();
  }
  if (node.nodeType === Node.TEXT_NODE && node.textContent?.trim()) {
    return measureContents(node);
  }
  return undefined;
}

function isInlineLevel(element: Element): boolean {
  return getComputedStyle(element).display.startsWith('inline');
}

function measureContents(node: Node): DOMRect | undefined {
  const range = document.createRange();
  range.selectNodeContents(node);
  // jsdom has no layout, so a consumer's tests would throw here.
  if (typeof range.getBoundingClientRect !== 'function') return undefined;
  return range.getBoundingClientRect();
}

function updateScrolledState(container: HTMLElement): void {
  container.toggleAttribute('data-table-scrolled', container.scrollLeft !== 0);
}

function getInitialScrollPosition(
  container: HTMLElement,
  hasActions: boolean,
): number {
  const endPosition = container.scrollWidth - container.clientWidth;
  const initialPosition = hasActions ? endPosition : 0;
  const isRtl = getComputedStyle(container).direction === 'rtl';
  return isRtl ? -initialPosition : initialPosition;
}

function getColumnMinimumWidth(
  header: HTMLElement,
  containerWidth: number,
  columnWidth: number,
): number {
  if (header.hasAttribute('data-table-column-fixed')) {
    return columnWidth;
  }
  const value = header.dataset.tableColumnMinWidth ?? '75';
  if (value.endsWith('%')) return (parseFloat(value) * containerWidth) / 100;
  return parseFloat(value);
}

function measureColumns(
  headers: readonly HTMLTableCellElement[],
  containerWidth: number,
): ColumnMeasurements[] {
  return headers.map((header) => {
    const width = header.getBoundingClientRect().width;
    return {
      isPinned: header.hasAttribute('data-table-column-pinned'),
      isActions: header.hasAttribute('data-table-column-actions'),
      minimumWidth: getColumnMinimumWidth(header, containerWidth, width),
      width,
    };
  });
}

function getMinimumTableWidth(
  columns: readonly ColumnMeasurements[],
  borderWidth: number,
): number {
  const pinnedColumns = columns.filter((column) => column.isPinned);
  if (!pinnedColumns.length) return 0;

  const actionsColumn = columns.find((column) => column.isActions);
  const firstScrollableColumn = columns.find((column) => !column.isPinned);
  const visibleColumn = actionsColumn ?? firstScrollableColumn;
  const pinnedMinimumWidth = pinnedColumns.reduce(
    (total, column) => total + column.minimumWidth,
    0,
  );
  return pinnedMinimumWidth + (visibleColumn?.minimumWidth ?? 0) + borderWidth;
}

function getPinnedColumnOffsets(
  columns: readonly ColumnMeasurements[],
): ReadonlyMap<number, number> {
  const offsets = new Map<number, number>();
  let pinnedWidth = 0;
  columns.forEach(({ isPinned, width }, index) => {
    if (!isPinned) return;
    offsets.set(index, pinnedWidth);
    pinnedWidth += width;
  });
  return offsets;
}

function applyColumnRoles(
  table: HTMLTableElement,
  offsets: ReadonlyMap<number, number>,
  actionsIndex: number,
): void {
  const rows = table.querySelectorAll<HTMLTableRowElement>(
    ':scope > thead > tr, :scope > tbody:not([data-empty]) > tr',
  );
  const lastPinnedIndex = Math.max(-1, ...offsets.keys());
  rows.forEach((row) => {
    Array.from(row.cells).forEach((cell, index) => {
      applyCellPinning(cell, offsets.get(index));
      cell.toggleAttribute('data-table-pinned-last', index === lastPinnedIndex);
      cell.toggleAttribute('data-table-actions', index === actionsIndex);
    });
  });
}

function applyCellPinning(
  cell: HTMLTableCellElement,
  offset: number | undefined,
): void {
  if (offset !== undefined) {
    cell.setAttribute('data-table-pinned', '');
    const value = `${offset}px`;
    if (cell.style.getPropertyValue('--table-pinned-offset') !== value) {
      cell.style.setProperty('--table-pinned-offset', value);
    }
    return;
  }
  if (cell.hasAttribute('data-table-pinned')) {
    cell.removeAttribute('data-table-pinned');
    cell.style.removeProperty('--table-pinned-offset');
  }
}

function updateResizeObserverTargets(
  observer: ResizeObserver,
  observedElements: Set<Element>,
  currentElements: Element[],
): void {
  const nextElements = new Set(currentElements);
  observedElements.forEach((element) => {
    if (!nextElements.has(element)) {
      observer.unobserve(element);
      observedElements.delete(element);
    }
  });
  nextElements.forEach((element) => {
    if (!observedElements.has(element)) {
      observer.observe(element);
      observedElements.add(element);
    }
  });
}
