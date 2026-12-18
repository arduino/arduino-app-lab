import { vi } from 'vitest';

import { BrickVersionRow, BrickVersionsState } from '../../../BrickDetail.type';

const MIB = 1024 * 1024;

export const rows: BrickVersionRow[] = [
  {
    version: '0.4.0',
    sizeBytes: 300 * MIB,
    isInstalled: true,
    isLatest: true,
    pinnedBy: [],
    usedByLatest: ['Plant moisture alerts'],
    usedByAppCount: 1,
  },
  {
    version: '0.3.2',
    sizeBytes: 200 * MIB,
    isInstalled: true,
    isLatest: false,
    pinnedBy: [],
    usedByLatest: [],
    usedByAppCount: 0,
  },
  {
    version: '0.3.1',
    sizeBytes: 100 * MIB,
    isInstalled: false,
    isLatest: false,
    pinnedBy: [],
    usedByLatest: [],
    usedByAppCount: 0,
  },
];

export const makeVersions = (
  overrides: Partial<BrickVersionsState> = {},
): BrickVersionsState => ({
  hasReleases: true,
  rows,
  isLoading: false,
  boardName: 'Kitchen board',
  pendingVersions: [],
  install: vi.fn(() => Promise.resolve()),
  uninstall: vi.fn(() => Promise.resolve()),
  uninstallBrick: vi.fn(() => Promise.resolve()),
  ...overrides,
});
