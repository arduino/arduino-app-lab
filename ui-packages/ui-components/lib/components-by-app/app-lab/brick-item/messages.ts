import { defineMessages } from 'react-intl';

export const messages = defineMessages({
  removeBrickLabel: {
    id: 'brickItem.removeBrickLabel',
    defaultMessage: 'Remove',
    description:
      'Label for the context menu item to remove a brick from the app',
  },
  deleteCustomBrickLabel: {
    id: 'brickItem.deleteCustomBrickLabel',
    defaultMessage: 'Delete',
    description:
      "Label for the context menu item to delete one of the App's custom Bricks",
  },
  renameBrickLabel: {
    id: 'brickItem.renameBrickLabel',
    defaultMessage: 'Rename',
    description: 'Label for the context menu item to rename a brick',
  },
  customBrickSuffix: {
    id: 'brickItem.customBrickSuffix',
    defaultMessage: 'Custom',
    description:
      "Shown after the name of one of the App's custom Bricks in the Files panel",
  },
  missingConfigTooltip: {
    id: 'brickItem.missingConfigTooltip',
    defaultMessage: 'Missing configuration files',
    description:
      'Tooltip message shown when a brick is missing its configuration (e.g. not found in the project)',
  },
});
