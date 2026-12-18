import {
  BRICK_INSTALLED,
  BRICK_NOT_INSTALLED,
  BrickInstallState,
  BrickSource,
  BrickVersion,
} from './orchestratorApi.type';

interface ApiBrick {
  source?: BrickSource;
  versions?: BrickVersion[] | null;
}

// A CLI before v0.15.0-rc.4 sends no `source`. The Brick versions routes ship
// in v0.15.0, and App Lab supports none of its earlier release candidates.
export const hasBrickVersionsApi = (brick: ApiBrick): boolean =>
  brick.source !== undefined;

// Where a Brick comes from. A CLI before v0.15.0-rc.4 sends no `source`. In
// v0.14 `author` is "Arduino" for a built-in Brick and "App" for an App's own
// Brick.
// An App Brick the CLI cannot find has no `source`, and counts as an index
// Brick.
type BrickOrigin = { source?: BrickSource; author?: string };

export const isLocalBrick = (brick: BrickOrigin | undefined): boolean => {
  if (brick?.source) {
    return brick.source === 'local';
  }
  return brick?.author === 'App';
};

export const isBuiltinBrick = (brick: BrickOrigin | undefined): boolean => {
  if (brick?.source) {
    return brick.source === 'builtin';
  }
  return brick?.author === 'Arduino';
};

export const isIndexBrick = (brick: BrickOrigin | undefined): boolean => {
  if (brick?.source) {
    return brick.source === 'index';
  }
  return !!brick && !isLocalBrick(brick) && !isBuiltinBrick(brick);
};

// The CLI's own rule (`BrickListItem.IsInstalled`): a built-in or local Brick
// is installed; an index Brick is installed when one of its versions is.
export function mapBrickResponse<T extends ApiBrick>(
  brick: T,
): T & BrickInstallState {
  if (!hasBrickVersionsApi(brick)) {
    // An older CLI sends `status` itself.
    return brick;
  }
  const versions = brick.versions ?? [];
  const installed = versions.find((version) => version.installed);
  const isInstalled =
    isBuiltinBrick(brick) || isLocalBrick(brick) || !!installed;
  return {
    ...brick,
    status: isInstalled ? BRICK_INSTALLED : BRICK_NOT_INSTALLED,
    version: (installed ?? versions[0])?.version,
  };
}
