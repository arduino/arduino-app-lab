import { describe, expect, it } from 'vitest';

import { BrickVersionRow } from '../../../BrickDetail.type';
import { getInstalledSizeBytes, getVersionColumns } from './versionFormat';

const row = (
  version: string,
  isInstalled: boolean,
  sizeBytes?: number,
): BrickVersionRow => ({ version, isInstalled, isLatest: false, sizeBytes });

describe('getVersionColumns', () => {
  it('shows the size column when one row has a size', () => {
    expect(
      getVersionColumns([row('1.1.0', false, 2048), row('0.9.0', true)])
        .hasSize,
    ).toBe(true);
  });

  it('hides the size column when no row has a size', () => {
    expect(getVersionColumns([row('0.9.0', true)]).hasSize).toBe(false);
  });
});

describe('getInstalledSizeBytes', () => {
  it('adds the sizes of the installed versions', () => {
    expect(
      getInstalledSizeBytes([
        row('1.1.0', true, 2048),
        row('1.0.0', true, 1024),
        row('0.9.0', false),
      ]),
    ).toBe(3072);
  });

  it('gives nothing when an installed version has no size', () => {
    expect(
      getInstalledSizeBytes([row('1.1.0', true, 2048), row('0.9.0', true)]),
    ).toBeUndefined();
  });
});
