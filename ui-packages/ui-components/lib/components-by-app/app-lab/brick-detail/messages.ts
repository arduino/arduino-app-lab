import { defineMessages } from 'react-intl';

export const messages = defineMessages({
  overviewTab: {
    id: 'brickDetail.overview',
    defaultMessage: 'Overview',
    description: 'Label for the overview tab',
  },
  examplesTab: {
    id: 'brickDetail.examples',
    defaultMessage: 'Usage examples',
    description: 'Label for the examples tab',
  },
  documentationTab: {
    id: 'brickDetail.documentation',
    defaultMessage: 'API documentation',
    description: 'Label for the documentation tab',
  },
  aiModelsTab: {
    id: 'brickDetail.aiModels',
    defaultMessage: 'AI models',
    description: 'Label for the AI models tab',
  },
  versionsTab: {
    id: 'brickDetail.versions',
    defaultMessage: 'Versions',
    description: 'Label for the Versions tab',
  },
  tabNeedsInstall: {
    id: 'brickDetail.tabNeedsInstall',
    defaultMessage: 'Available once this Brick is installed',
    description:
      'Tooltip on a Brick detail tab that is disabled because the Brick is not on the board, on the Bricks page and in the editor',
  },
  installBrick: {
    id: 'brickDetail.installBrick',
    defaultMessage: 'Install',
    description:
      'Button in the Brick header that installs the latest version of the Brick on the board',
  },
  installingBrick: {
    id: 'brickDetail.installingBrick',
    defaultMessage: 'Installing…',
    description: 'Install button in the Brick header while the Brick installs',
  },
  reviewVersions: {
    id: 'brickDetail.reviewVersions',
    defaultMessage: 'Review versions',
    description:
      'Menu item in the editor Brick header that opens the Versions tab',
  },
  versionsIntro: {
    id: 'brickDetail.versions.intro',
    defaultMessage:
      'Every version of this Brick, installed or not. Install gets the latest version.',
    description: 'Text above the table of Brick versions on the Bricks page',
  },
  versionsColumnVersion: {
    id: 'brickDetail.versions.columnVersion',
    defaultMessage: 'Version',
    description: 'Column heading in the Brick versions table',
  },
  versionsColumnSize: {
    id: 'brickDetail.versions.columnSize',
    defaultMessage: 'Size',
    description:
      'Column heading in the Brick versions table: size on the board',
  },
  versionsColumnUsedBy: {
    id: 'brickDetail.versions.columnUsedBy',
    defaultMessage: 'Used by',
    description:
      'Column heading in the Brick versions table: the Apps that use the version',
  },
  versionsColumnActions: {
    id: 'brickDetail.versions.columnActions',
    defaultMessage: 'Actions',
    description:
      'Hidden column heading in the Brick versions table, read by screen readers: Install and the "…" menu',
  },
  versionsColumnStatus: {
    id: 'brickDetail.versions.columnStatus',
    defaultMessage: 'Status',
    description:
      'Hidden column heading in the editor Brick versions table, read by screen readers: In use, Pinned and Install',
  },
  versionsNotUsed: {
    id: 'brickDetail.versions.notUsed',
    defaultMessage: '—',
    description: 'Used by cell when no App uses the version',
  },
  versionsInstall: {
    id: 'brickDetail.versions.install',
    defaultMessage: 'Install',
    description: 'Button on a Brick version that is not on the board',
  },
  versionsInstalling: {
    id: 'brickDetail.versions.installing',
    defaultMessage: 'Installing…',
    description: 'Install button on a Brick version while it installs',
  },
  versionsInstallLabel: {
    id: 'brickDetail.versions.installLabel',
    defaultMessage: 'Install {version}',
    description: 'Accessible name of the Install button on a Brick version',
  },
  versionsRowMenuLabel: {
    id: 'brickDetail.versions.rowMenuLabel',
    defaultMessage: 'Actions for {version}',
    description:
      'Accessible name of the "…" menu on an installed Brick version',
  },
  versionsUninstall: {
    id: 'brickDetail.versions.uninstall',
    defaultMessage: 'Uninstall {version}',
    description: 'Menu item that removes one Brick version from the board',
  },
  versionsLatestRow: {
    id: 'brickDetail.versions.latestRow',
    defaultMessage: 'Latest ({version})',
    description:
      'Versions tab: the row for Apps that always use the newest version of the Brick',
  },
  versionsLatestRowNoVersion: {
    id: 'brickDetail.versions.latestRowNoVersion',
    defaultMessage: 'Latest',
    description: 'Versions tab: the Latest row when no version is known',
  },
  versionsLatestRowVersion: {
    id: 'brickDetail.versions.latestRowVersion',
    defaultMessage: '({version})',
    description:
      'Versions tab: the version after "Latest", shown in a lighter colour',
  },
  versionsLatestTooltip: {
    id: 'brickDetail.versions.latestTooltip',
    defaultMessage:
      "You'll always use the latest installed version of this Brick.",
    description: 'Tooltip on the (i) next to the Latest choice',
  },
  versionsLatestInfoLabel: {
    id: 'brickDetail.versions.latestInfoLabel',
    defaultMessage: 'About Latest',
    description: 'Accessible name of the (i) next to the Latest choice',
  },
  versionsPickerLabel: {
    id: 'brickDetail.versions.pickerLabel',
    defaultMessage: 'Version used by {appName}',
    description:
      'Accessible name of the group of version choices in the editor',
  },
  versionsInUse: {
    id: 'brickDetail.versions.inUse',
    defaultMessage: 'In use',
    description: 'Tag on the version the App uses',
  },
  versionsPinned: {
    id: 'brickDetail.versions.pinned',
    defaultMessage: 'Pinned',
    description: 'Tag on the version the App is pinned to',
  },
  versionNotInstalled: {
    id: 'brickDetail.versions.notInstalled',
    defaultMessage: 'Version {version} isn’t installed on {boardName}',
    description:
      'Title of the banner, and tooltip of the warning icon, when the version the App uses is not on the board',
  },
  versionRemovedByAuthor: {
    id: 'brickDetail.versions.removedByAuthor',
    defaultMessage: 'The author removed version {version}',
    description:
      'Tooltip of the warning icon on a version row, and title of the banner, when the Brick author removed that version',
  },
  versionRemovedDescription: {
    id: 'brickDetail.versions.removedDescription',
    defaultMessage:
      '{appName} still runs, because this version is installed. You can’t install it again on other boards.',
    description:
      'Text of the banner when the Brick author removed the version the App uses',
  },
  versionNotInstalledNoBoard: {
    id: 'brickDetail.versions.notInstalledNoBoard',
    defaultMessage: 'Version {version} isn’t installed on the board',
    description:
      'Same as brickDetail.versions.notInstalled when the board has no name',
  },
  versionNotInstalledDescription: {
    id: 'brickDetail.versions.notInstalledDescription',
    defaultMessage:
      '{appName} uses this version and won’t run. Install it again or use another version.',
    description:
      'Text of the banner when the version the App uses is not on the board',
  },
  versionNotInstalledInstall: {
    id: 'brickDetail.versions.notInstalledInstall',
    defaultMessage: 'Install {version}',
    description: 'Banner button that installs the version the App uses',
  },
  versionNotInstalledUseOther: {
    id: 'brickDetail.versions.notInstalledUseOther',
    defaultMessage: 'Use other versions',
    description: 'Banner button that opens the Versions tab',
  },
  fileNotFound: {
    id: 'brickDetail.fileNotFound',
    defaultMessage: 'File not found',
    description: 'Message displayed when a file is not found',
  },
  installedStatus: {
    id: 'brickDetail.installedStatus',
    defaultMessage: 'Installed',
    description:
      'Status in the Brick header when the Brick is installed on the board',
  },
  brickMenuLabel: {
    id: 'brickDetail.brickMenuLabel',
    defaultMessage: 'Brick actions',
    description:
      'Accessible name and tooltip of the "…" menu button in the Brick header',
  },
  uninstallBrick: {
    id: 'brickDetail.uninstallBrick',
    defaultMessage: 'Uninstall Brick',
    description: 'Menu item that removes the Brick from the board',
  },
  usedByAppsNotice: {
    id: 'brickDetail.usedByAppsNotice',
    defaultMessage:
      '{count, plural, one {{apps} still uses this Brick. Install it to run it.} other {{apps} still use this Brick. Install it to run them.}}',
    description:
      'Warning below the Brick header when the Brick is not on the board and Apps use it. {apps} is the list of App names',
  },
  thirdPartyTitle: {
    id: 'brickDetail.thirdPartyTitle',
    defaultMessage: 'Third-party Brick',
    description:
      'Title of the popover next to the name of a Brick not made by Arduino, and the label of its info button',
  },
  thirdPartyDescription: {
    id: 'brickDetail.thirdPartyDescription',
    defaultMessage:
      'This Brick is not developed or maintained by Arduino. It is provided by its author as is, under its own license. Arduino runs only basic checks: for support, contact the author.',
    description: 'Body of the popover next to the name of a third-party Brick',
  },
  addedStatus: {
    id: 'brickDetail.addedStatus',
    defaultMessage: 'Added',
    description:
      'Status in the editor Brick header when the App uses the Brick',
  },
  removeFromApp: {
    id: 'brickDetail.removeFromApp',
    defaultMessage: 'Remove from {appName}',
    description:
      'Menu item in the editor Brick header that removes the Brick from the App',
  },
  addToApp: {
    id: 'brickDetail.addToApp',
    defaultMessage: 'Add',
    description:
      'Button in the editor Brick header that adds the Brick to the App',
  },
  addingToApp: {
    id: 'brickDetail.addingToApp',
    defaultMessage: 'Adding…',
    description:
      'Add button in the editor Brick header while the Brick is being added',
  },
  downloadingToApp: {
    id: 'brickDetail.downloadingToApp',
    defaultMessage: 'Downloading…',
    description:
      'Add button in the editor Brick header while the Brick is downloaded and installed on the board before it is added',
  },
  addToAppLabel: {
    id: 'brickDetail.addToAppLabel',
    defaultMessage: 'Add {brickName} to {appName}',
    description: 'Accessible name of the Add button in the editor Brick header',
  },
  configureButton: {
    id: 'brickDetail.configureButton',
    defaultMessage: 'Brick configuration',
    description: 'Label for the configure button',
  },
  usedInTitle: {
    id: 'brickDetail.usedInTitle',
    defaultMessage: 'Used in',
    description: 'Title for the section listing apps that use the brick',
  },
  seeExample: {
    id: 'brickDetail.seeExample',
    defaultMessage: 'See example',
    description: 'Label for the button to see the example',
  },
  suggestedModelsSectionTitle: {
    id: 'brickDetail.suggestedModelsSectionTitle',
    defaultMessage: 'Suggested models',
    description:
      'Title of the section listing the models suggested for a brick',
  },
  userModelSectionTitle: {
    id: 'brickDetail.userModelSectionTitle',
    defaultMessage: 'Bring your own model',
    description:
      'Title of the section to link a user-provided AI model to the brick',
  },
  trainNewModelSectionTitle: {
    id: 'brickDetail.trainNewModelSectionTitle',
    defaultMessage: 'Train new AI model on Edge Impulse',
    description: 'Title of the section to train a new AI model on Edge Impulse',
  },
  trainNewModelButton: {
    id: 'brickDetail.trainNewModelButton',
    defaultMessage: 'Train new AI model',
    description: 'Label for the button to train a new AI model',
  },
  trainNewModelDescription: {
    id: 'brickDetail.trainNewModelDescription',
    defaultMessage:
      'Create and train your own AI model using Edge Impulse Studio. An <strong>Arduino account login is required.</strong>',
    description: 'Description for the action to train a new AI model',
  },
  linkHuggingFaceButton: {
    id: 'brickDetail.linkHuggingFaceButton',
    defaultMessage: 'Add model from Hugging Face',
    description: 'Label for the button to add a model from Hugging Face',
  },
  repositoryLink: {
    id: 'brickDetail.repositoryLink',
    defaultMessage: 'Repository',
    description:
      'Link in the Brick header that opens the Brick source repository outside App Lab',
  },
  boardOfflineTitle: {
    id: 'brickDetail.boardOfflineTitle',
    defaultMessage: 'Your board is offline',
    description:
      'Title of the editor Brick Overview when the board has no internet connection',
  },
  boardOfflineDescription: {
    id: 'brickDetail.boardOfflineDescription',
    defaultMessage:
      'This Brick’s README comes from the internet. Connect your board to see it and to add the Brick.',
    description:
      'Text of the editor Brick Overview when the board has no internet connection',
  },
  computerOfflineTitle: {
    id: 'brickDetail.computerOfflineTitle',
    defaultMessage: 'Your computer is offline',
    description:
      'Title of the Brick Overview when App Lab cannot download the README of a Brick that is not installed',
  },
  computerOfflineDescription: {
    id: 'brickDetail.computerOfflineDescription',
    defaultMessage:
      'This Brick’s README comes from the internet. Connect your computer to see it.',
    description:
      'Text of the Brick Overview when App Lab cannot download the README of a Brick that is not installed',
  },
  boardOfflineTryAgain: {
    id: 'brickDetail.boardOfflineTryAgain',
    defaultMessage: 'Try again',
    description:
      'Button in the Brick Overview that checks the internet connection again',
  },
  brickLoadErrorTitle: {
    id: 'brickDetail.brickLoadErrorTitle',
    defaultMessage: 'Something went wrong',
    description:
      'Title of the Brick Overview when the download of the README of a Brick that is not installed fails',
  },
  brickLoadErrorDescription: {
    id: 'brickDetail.brickLoadErrorDescription',
    defaultMessage: 'We couldn’t load this Brick. Try again in a moment.',
    description:
      'Text of the Brick Overview when the download of the README of a Brick that is not installed fails',
  },
  deprecatedBadge: {
    id: 'brickDetail.deprecatedBadge',
    defaultMessage: 'Deprecated',
    description:
      'Badge after the name of a Brick whose author removed it from GitHub',
  },
  removedFromGitHubNotice: {
    id: 'brickDetail.removedFromGitHubNotice',
    defaultMessage:
      'This Brick was removed from GitHub by its author and is deprecated. It keeps working in your Apps, but you can’t install other versions.',
    description:
      'Warning under the header of a Brick whose author removed it from GitHub',
  },
  readmeNotAvailableTitle: {
    id: 'brickDetail.readmeNotAvailableTitle',
    defaultMessage: 'README not available',
    description:
      'Title of the Brick Overview when the author removed the Brick from GitHub',
  },
  readmeNotAvailableDescription: {
    id: 'brickDetail.readmeNotAvailableDescription',
    defaultMessage:
      'The author removed this Brick from GitHub. The installed version keeps working in your Apps.',
    description:
      'Text of the Brick Overview when the author removed the Brick from GitHub',
  },
});
