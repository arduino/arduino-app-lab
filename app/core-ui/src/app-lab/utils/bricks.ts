import {
  AppBrickListItem,
  BRICK_NOT_INSTALLED,
  BrickListItem,
} from '@cloud-editor-mono/infrastructure';

// The CLI's App Brick status when the version the App uses is not on the
// board; the Bricks list spells it `BRICK_NOT_INSTALLED`.
const APP_BRICK_NOT_INSTALLED = 'not_installed';

// For a Brick it cannot find, the CLI sends the id as the name and an empty
// author and description. Before v0.15.0-rc.3 it sends no description at all.
function listedFields(
  brick: AppBrickListItem,
  listed: BrickListItem | undefined,
): Partial<BrickListItem> {
  if (!listed) {
    return {};
  }
  const hasOwnName = !!brick.name && brick.name !== brick.id;
  return {
    name: hasOwnName ? brick.name : listed.name,
    author: brick.author || listed.author,
    description: brick.description || listed.description,
    source: brick.source ?? listed.source,
  };
}

export function mergeAppBricks(
  appBricks: AppBrickListItem[] = [],
  catalogue: BrickListItem[] = [],
): BrickListItem[] {
  const addedIds = new Set(appBricks.map((brick) => brick.id));
  const catalogueById = new Map(catalogue.map((brick) => [brick.id, brick]));
  return [
    ...appBricks.map((brick): BrickListItem => {
      const listed = catalogueById.get(brick.id);
      const isNotOnBoard = brick.status === APP_BRICK_NOT_INSTALLED;
      const status = isNotOnBoard ? BRICK_NOT_INSTALLED : brick.status;
      return {
        ...brick,
        ...listedFields(brick, listed),
        status,
        // The App Brick has no versions; the Bricks list has them.
        ...(isNotOnBoard && listed && { versions: listed.versions }),
      };
    }),
    ...catalogue.filter((brick) => !addedIds.has(brick.id)),
  ];
}
