import { BrickRequestError } from '@cloud-editor-mono/infrastructure';

import {
  isBrickInUseError,
  readUninstalledVersions,
} from './brickUninstallErrors';

describe('isBrickInUseError', () => {
  it('is true for a 409 only', () => {
    expect(
      isBrickInUseError(new BrickRequestError('in use', { status: 409 })),
    ).toBe(true);
    expect(
      isBrickInUseError(new BrickRequestError('failed', { status: 500 })),
    ).toBe(false);
    expect(isBrickInUseError(new Error('in use'))).toBe(false);
  });
});

describe('readUninstalledVersions', () => {
  it('reads the versions of the error body', () => {
    const error = new BrickRequestError('disk error', {
      status: 500,
      versions: ['1.0.0', '1.1.0'],
    });
    expect(readUninstalledVersions(error)).toEqual(['1.0.0', '1.1.0']);
  });

  it('returns no versions when the error body lists none', () => {
    expect(
      readUninstalledVersions(
        new BrickRequestError('disk error', { status: 500, versions: [] }),
      ),
    ).toEqual([]);
  });

  it('returns no versions when the error has no versions', () => {
    expect(
      readUninstalledVersions(
        new BrickRequestError('disk error', { status: 500 }),
      ),
    ).toEqual([]);
    expect(readUninstalledVersions(new Error('disk error'))).toEqual([]);
  });
});
