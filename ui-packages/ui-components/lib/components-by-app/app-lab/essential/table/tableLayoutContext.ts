import { createContext } from 'react';

export const TableActionsWidthContext = createContext<number | undefined>(
  undefined,
);

// Ids of the pinned columns without a width that come after the first one.
export const TableFixedPinnedColumnsContext = createContext<
  ReadonlySet<string>
>(new Set());
