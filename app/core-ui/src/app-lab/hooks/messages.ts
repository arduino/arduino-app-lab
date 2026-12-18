import { defineMessages } from 'react-intl';

export const messages = defineMessages({
  generalWorkspace: {
    id: 'appLab.agentWorkspaces.general',
    defaultMessage: 'Arduino Apps',
    description:
      'Name of the agent workspace covering the whole board, rather than one app',
  },
  brickSearchPlaceholder: {
    id: 'appLab.brickListSearch.placeholder',
    defaultMessage: 'Search',
    description: 'Placeholder of the search field above a list of Bricks',
  },
  sketchLibrarySearchPlaceholder: {
    id: 'appLab.sketchLibraryListSearch.placeholder',
    defaultMessage: 'Search',
    description:
      'Placeholder of the search field in the Sketch libraries panel',
  },
  brickSource: {
    id: 'appLab.brickListSearch.source',
    defaultMessage: 'Source',
    description: 'Label of the Brick filter group by who made the Brick',
  },
  brickSourceArduino: {
    id: 'appLab.brickListSearch.sourceArduino',
    defaultMessage: 'Arduino',
    description: 'Brick source filter option: Bricks made by Arduino',
  },
  brickSourceCommunity: {
    id: 'appLab.brickListSearch.sourceCommunity',
    defaultMessage: 'Community',
    description: 'Brick source filter option: every Brick not made by Arduino',
  },
  brickStatus: {
    id: 'appLab.brickListSearch.status',
    defaultMessage: 'Status',
    description:
      'Label of the Brick filter group by install state on the board',
  },
  brickStatusInstalled: {
    id: 'appLab.brickListSearch.statusInstalled',
    defaultMessage: 'Installed',
    description: 'Brick status filter option: Bricks installed on the board',
  },
  brickStatusNotInstalled: {
    id: 'appLab.brickListSearch.statusNotInstalled',
    defaultMessage: 'Not installed',
    description:
      'Brick status filter option: Bricks not installed on the board',
  },
  brickNoMatchItems: {
    id: 'appLab.brickListSearch.noMatchItems',
    defaultMessage: 'Bricks',
    description:
      'Plural noun used in the no-match message: No Bricks match "<query>".',
  },
  brickVersionInstalled: {
    id: 'appLab.brickVersions.installed',
    defaultMessage: '“{brickName}” {version} installed',
    description: 'Toast after a Brick version is installed on the board',
  },
  brickVersionInstallFailed: {
    id: 'appLab.brickVersions.installFailed',
    defaultMessage: 'Couldn’t install “{brickName}” {version}.',
    description: 'Error toast when a Brick version could not be installed',
  },
  brickVersionUninstalled: {
    id: 'appLab.brickVersions.uninstalled',
    defaultMessage: '“{brickName}” {version} uninstalled',
    description: 'Toast after a Brick version is removed from the board',
  },
  brickInUse: {
    id: 'appLab.brickVersions.brickInUse',
    defaultMessage:
      'Couldn’t uninstall “{brickName}”. An App that uses it is running',
    description:
      'Error toast when the board refuses to uninstall a Brick, or a version of it, that a running App uses. Nothing was removed',
  },
  brickInUseByApp: {
    id: 'appLab.brickVersions.brickInUseByApp',
    defaultMessage:
      'Couldn’t uninstall “{brickName}”. “{appName}” is running and uses it',
    description:
      'Error toast when the board refuses to uninstall a Brick, or a version of it, that the named running App uses. Nothing was removed',
  },
  brickInUseGoToApp: {
    id: 'appLab.brickVersions.brickInUseGoToApp',
    defaultMessage: 'Go to App',
    description:
      'Toast action that opens the running App that blocks the Brick uninstall, so the user can stop it',
  },
  brickVersionUninstallFailed: {
    id: 'appLab.brickVersions.uninstallFailed',
    defaultMessage: 'Couldn’t uninstall “{brickName}” {version}.',
    description: 'Error toast when a Brick version could not be removed',
  },
  brickUninstalled: {
    id: 'appLab.brickVersions.brickUninstalled',
    defaultMessage: '“{brickName}” uninstalled from {boardName}',
    description:
      'Toast after every version of a Brick is removed from the board',
  },
  brickUninstalledNoBoard: {
    id: 'appLab.brickVersions.brickUninstalledNoBoard',
    defaultMessage: '“{brickName}” uninstalled from the board',
    description:
      'Same as appLab.brickVersions.brickUninstalled when the board has no name',
  },
  brickUninstallPartial: {
    id: 'appLab.brickVersions.uninstallPartial',
    defaultMessage:
      'Couldn’t uninstall {count, plural, one {version} other {versions}} {versions} of “{brickName}”. The other versions were uninstalled.',
    description:
      'Warning toast when some versions of a Brick could not be removed. {versions} is the list of those versions, {count} how many there are',
  },
  brickUninstallFailed: {
    id: 'appLab.brickVersions.brickUninstallFailed',
    defaultMessage: 'Couldn’t uninstall “{brickName}”.',
    description: 'Error toast when a Brick could not be removed from the board',
  },
  brickVersionsTryAgain: {
    id: 'appLab.brickVersions.tryAgain',
    defaultMessage: 'Try again',
    description:
      'Toast action that retries the uninstall of the versions that failed',
  },
  brickVersionPinned: {
    id: 'appLab.brickVersions.pinned',
    defaultMessage: '“{brickName}” {version} pinned in {appName}',
    description: 'Toast after an App is pinned to one Brick version',
  },
  brickVersionPinFailed: {
    id: 'appLab.brickVersions.pinFailed',
    defaultMessage: 'Couldn’t pin “{brickName}” {version} in {appName}.',
    description: 'Error toast when an App could not be pinned to a version',
  },
  brickUsesLatest: {
    id: 'appLab.brickVersions.usesLatest',
    defaultMessage: '{appName} now always uses the latest version',
    description: 'Toast after an App moves from a pinned version to Latest',
  },
  brickUsesLatestFailed: {
    id: 'appLab.brickVersions.usesLatestFailed',
    defaultMessage: 'Couldn’t move {appName} to the latest version.',
    description: 'Error toast when an App could not move to Latest',
  },
});
