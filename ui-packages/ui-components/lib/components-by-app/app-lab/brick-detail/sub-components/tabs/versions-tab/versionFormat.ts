import { formatBytes } from '../../../../../../utils';
import { BrickVersionRow } from '../../../BrickDetail.type';

export const formatVersionSize = (bytes?: number): string | undefined =>
  bytes === undefined ? undefined : formatBytes(bytes);

// undefined when an installed version has no size.
export const getInstalledSizeBytes = (
  rows: BrickVersionRow[],
): number | undefined => {
  const installed = rows.filter((row) => row.isInstalled);
  if (installed.some((row) => row.sizeBytes === undefined)) {
    return undefined;
  }
  return installed.reduce((total, row) => total + (row.sizeBytes ?? 0), 0);
};

// Which optional columns have data: the CLI may send no size or Apps.
export const getVersionColumns = (
  rows: BrickVersionRow[],
): { hasSize: boolean; hasUsedBy: boolean } => ({
  hasSize: rows.some((row) => row.sizeBytes !== undefined),
  hasUsedBy: rows.some((row) => row.pinnedBy !== undefined),
});
