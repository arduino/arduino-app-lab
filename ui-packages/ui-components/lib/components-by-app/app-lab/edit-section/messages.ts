import { defineMessages } from 'react-intl';

export const messages = defineMessages({
  editorSidebar: {
    id: 'edit-section.editor-sidebar',
    description: 'Accessible label for editor sidebar navigation',
    defaultMessage: 'Editor sidebar',
  },
  createBrick: {
    id: 'edit-section.create-brick',
    description: 'Create a custom Brick from the sidebar',
    defaultMessage: 'Create',
  },
  addCatalogueItem: {
    id: 'edit-section.add-item',
    description: 'Add a Brick from a catalogue row',
    defaultMessage: 'Add',
  },
  addingCatalogueItem: {
    id: 'edit-section.adding-item',
    description: 'Catalogue row button while the Brick is being added',
    defaultMessage: 'Adding…',
  },
  downloadingCatalogueItem: {
    id: 'edit-section.downloading-item',
    description:
      'Catalogue row button while the Brick is downloaded and installed on the board before it is added',
    defaultMessage: 'Downloading…',
  },
  removeCatalogueItem: {
    id: 'edit-section.remove-item',
    description: 'Remove an item from the app',
    defaultMessage: 'Remove',
  },
  addNamedItem: {
    id: 'edit-section.add-named-item',
    description: 'Accessible label for adding the named Brick',
    defaultMessage: 'Add {name}',
  },
  removeNamedItem: {
    id: 'edit-section.remove-named-item',
    description: 'Accessible label for removing the named item',
    defaultMessage: 'Remove {name}',
  },
  installNamedItem: {
    id: 'edit-section.install-named-item',
    description: 'Accessible label for installing the named library',
    defaultMessage: 'Install {name}',
  },
  switchLibraryVersion: {
    id: 'edit-section.switch-library-version',
    description:
      'Button on an installed library after another version is picked. It installs that version in place of the current one',
    defaultMessage: 'Switch',
  },
  switchNamedLibraryVersion: {
    id: 'edit-section.switch-named-library-version',
    description:
      'Accessible label for switching the named library to the picked version',
    defaultMessage: 'Switch {name} to {version}',
  },
  installingLibrary: {
    id: 'edit-section.installing-library',
    description: 'Button text on a library row while the library installs',
    defaultMessage: 'Installing…',
  },
  switchingLibraryVersion: {
    id: 'edit-section.switching-library-version',
    description:
      'Button text on a library row while another version of the library installs',
    defaultMessage: 'Switching…',
  },
  libraryVersion: {
    id: 'edit-section.library-version',
    description: 'Accessible label for a library version selector',
    defaultMessage: 'Version of {name}',
  },
  versionMenuTitle: {
    id: 'edit-section.version-menu-title',
    defaultMessage: 'Version',
    description: 'Heading in a sketch library version menu',
  },
  brickAdded: {
    id: 'edit-section.brick-added',
    defaultMessage: 'Added',
    description: 'Status of a Brick already added to the app',
  },
  libraryAuthor: {
    id: 'edit-section.library-author',
    description: 'Author shown in a library row',
    defaultMessage: 'by {author}',
  },
  availableLibraries: {
    id: 'edit-section.available-libraries',
    description: 'Heading for libraries that can be installed in the app',
    defaultMessage: 'Available',
  },
  installLibrary: {
    id: 'edit-section.install-library',
    defaultMessage: 'Install',
    description: 'Button on a library row that installs the library',
  },
  removeLibrary: {
    id: 'edit-section.remove-library',
    defaultMessage: 'Remove',
    description: 'Button on an installed library row that removes the library',
  },
  libraryMoreInfo: {
    id: 'edit-section.library-more-info',
    defaultMessage: 'More info',
    description: 'Link on a library row to the library website',
  },
  noLibrariesMatch: {
    id: 'edit-section.no-libraries-match',
    defaultMessage: 'No libraries match “{query}”.',
    description:
      'Shown in the Sketch libraries panel when a search gives no result. query is the typed text',
  },
  noLibrariesFound: {
    id: 'edit-section.no-libraries-found',
    defaultMessage: 'No libraries found.',
    description:
      'Shown in the Sketch libraries panel when there is no search text and no library could be listed',
  },
  installedLibraries: {
    id: 'edit-section.installed-libraries',
    description: 'Heading for libraries installed in the app',
    defaultMessage: 'Installed',
  },
  coreLibrary: {
    id: 'edit-section.core-library',
    description: 'Badge for a library provided by the core',
    defaultMessage: 'Core',
  },
  coreLibraryTooltip: {
    id: 'edit-section.core-library-tooltip',
    description:
      'Tooltip on the Core tag of a library row. boardModel is the board type, for example Arduino UNO Q',
    defaultMessage:
      'Core library: pre-installed on your {boardModel}. It cannot be removed.',
  },
  libraryNoDescription: {
    id: 'edit-section.library-no-description',
    description:
      'Description of a non-core library row when the library has no description',
    defaultMessage: 'No description available.',
  },
  coreLibraryBoardFallback: {
    id: 'edit-section.core-library-board-fallback',
    description:
      'Used in the Core tag tooltip and the Core libraries section text in place of the board type when the type is not known',
    defaultMessage: 'board',
  },
  coreLibraries: {
    id: 'edit-section.core-libraries',
    description:
      'Header of the collapsible Core libraries section at the end of the Sketch libraries panel. count is the number of core libraries listed',
    defaultMessage: 'Core libraries ({count})',
  },
  coreLibrariesHelper: {
    id: 'edit-section.core-libraries-helper',
    description:
      'Text at the top of the expanded Core libraries section. boardModel is the board type, for example Arduino UNO Q',
    defaultMessage:
      'Pre-installed on your {boardModel}. They can’t be removed.',
  },
  addedBricks: {
    id: 'edit-section.added-bricks',
    defaultMessage: 'Added',
    description: 'Bricks already added to the current app',
  },
  availableBricks: {
    id: 'edit-section.available-bricks',
    defaultMessage: 'Available',
    description: 'Bricks available to add to the current app',
  },
  buildCustomBrick: {
    id: 'edit-section.build-custom-brick',
    defaultMessage: 'Build a custom Brick',
    description: 'Action below the editor Bricks catalogue',
  },
  loadingBricks: {
    id: 'edit-section.loading-bricks',
    defaultMessage: 'Loading Bricks',
    description: 'Accessible label while the editor Bricks catalogue loads',
  },
  bricksLoadError: {
    id: 'edit-section.bricks-load-error',
    defaultMessage: 'Bricks could not be loaded. Try again.',
    description: 'Error loading the editor Bricks catalogue',
  },
  retryCatalogue: {
    id: 'edit-section.retry-catalogue',
    defaultMessage: 'Try again',
    description: 'Retry loading the editor catalogue',
  },
  loadingSketchLibraries: {
    id: 'edit-section.loading-sketch-libraries',
    defaultMessage: 'Loading sketch libraries',
    description: 'Accessible label while the editor library catalogue loads',
  },
  sidebarCollapse: {
    id: 'edit-section.sidebar-collapse',
    defaultMessage: 'Collapse',
    description: 'Label sidebar toggle button',
  },
  sidebarExpand: {
    id: 'edit-section.sidebar-expand',
    defaultMessage: 'Expand',
    description: 'Label sidebar toggle button',
  },
  searchView: {
    id: 'app-files-section.search-view',
    defaultMessage: 'Search in files ({shortcut})',
    description:
      'Tooltip of the activity bar button that shows Search in files, with its keyboard shortcut',
  },
  bricksLabel: {
    id: 'edit-section.bricks-label',
    defaultMessage: 'Bricks',
    description:
      'Label for the Bricks group in the Files panel and for the Bricks button in the editor sidebar',
  },
  sketchLibrariesLabel: {
    id: 'edit-section.sketch-libraries-label',
    defaultMessage: 'Sketch libraries',
    description:
      'Label for the Sketch libraries group in the Files panel and for the Sketch libraries button in the editor sidebar',
  },
  filesLabel: {
    id: 'edit-section.files-label',
    defaultMessage: 'Files',
    description:
      'Label for the Files group in the Files panel and for the Files button in the editor sidebar',
  },
  addBrickButton: {
    id: 'edit-section.add-brick-button',
    defaultMessage: 'Add Brick',
    description: 'Button text to add a new brick to the app',
  },
  addSketchLibraryButton: {
    id: 'edit-section.add-sketch-library-button',
    defaultMessage: 'Add sketch library',
    description: 'Button text to add a new sketch library to the app',
  },
  addFileButton: {
    id: 'edit-section.add-file-button',
    defaultMessage: 'Add file',
    description: 'Button text to add a new file to the app',
  },
  noBricksAddedYet: {
    id: 'edit-section.no-bricks-added-yet',
    defaultMessage: 'No Bricks added yet',
    description: 'Message shown when there are no bricks added to the app',
  },
  noSketchLibrariesAddedYet: {
    id: 'edit-section.no-sketch-libraries-added-yet',
    defaultMessage: 'No sketch libraries added yet',
    description:
      'Message shown when there are no sketch libraries added to the app',
  },
  releaseReadonly: {
    id: 'edit-section.release-readonly',
    defaultMessage: "Items can't be added in releases",
    description: 'Message shown on disabled action buttons for releases',
  },
  exampleReadonly: {
    id: 'edit-section.example-readonly',
    defaultMessage: "Items can't be added in examples",
    description: 'Message shown on disabled action buttons for examples',
  },
  noSketchPopoverText: {
    id: 'edit-section.no-sketch-popover-text',
    defaultMessage:
      'To add a sketch library, your App must include a sketch folder containing:',
    description:
      'Popover on the disabled add sketch library button when the app has no sketch. A list of the two file names follows it.',
  },
  addSketchFolderButton: {
    id: 'edit-section.add-sketch-folder-button',
    defaultMessage: 'Create sketch folder',
    description:
      'Button in the no-sketch popover that creates the sketch folder with sketch.ino and sketch.yaml',
  },
  offlinePopoverText: {
    id: 'edit-section.offline-popover-text',
    defaultMessage: 'Connect your {boardType} to the internet to use libraries',
    description:
      'Popover on the disabled add sketch library button when the board has no internet. boardType is the board type, for example Arduino UNO Q',
  },
  offlinePopoverBoardFallback: {
    id: 'edit-section.offline-popover-board-fallback',
    defaultMessage: 'board',
    description:
      'Used in the offline popover text in place of the board type when the type is not known',
  },
  offlinePopoverConnectButton: {
    id: 'edit-section.offline-popover-connect-button',
    defaultMessage: 'CONNECT',
    description:
      'Button in the offline popover that opens the network settings dialog. Written in capitals.',
  },
  lspBannerWaitingTitle: {
    id: 'edit-section.lsp-banner-waiting-title',
    defaultMessage: 'Installing advanced language support',
    description:
      'Title of the banner shown when LSP is not available for the current app',
  },
  lspBannerWaitingDescription: {
    id: 'edit-section.lsp-banner-waiting-description',
    defaultMessage: 'This may take a few minutes.',
    description:
      'Description of the banner shown when LSP is not available for the current app',
  },
  brickVersionNotInstalled: {
    id: 'edit-section.brickVersionNotInstalled',
    defaultMessage: 'Version {version} isn’t installed on {boardName}',
    description:
      'Tooltip on a Brick in the Files Bricks group when the version the App uses is not on the board',
  },
  brickVersionNotInstalledNoBoard: {
    id: 'edit-section.brickVersionNotInstalledNoBoard',
    defaultMessage: 'Version {version} isn’t installed on the board',
    description:
      'Same as edit-section.brickVersionNotInstalled when the board has no name',
  },
  brickVersionRemoved: {
    id: 'edit-section.brickVersionRemoved',
    defaultMessage: 'The author removed version {version}',
    description:
      'Tooltip on a Brick in the Files Bricks group when the Brick author removed the version the App uses',
  },
  brickNotInstalled: {
    id: 'edit-section.brickNotInstalled',
    defaultMessage: 'This Brick isn’t installed on {boardName}',
    description:
      'Tooltip on a Brick of the App, with no versions such as an Arduino Brick, that is not on the board',
  },
  brickNotInstalledNoBoard: {
    id: 'edit-section.brickNotInstalledNoBoard',
    defaultMessage: 'This Brick isn’t installed on the board',
    description:
      'Same as edit-section.brickNotInstalled when the board has no name',
  },
  brickDownloadTitle: {
    id: 'edit-section.brickDownloadTitle',
    defaultMessage: 'Downloading {brickName} {version}',
    description: 'Title of the toast shown while a Brick downloads',
  },
  brickDownloadDescription: {
    id: 'edit-section.brickDownloadDescription',
    defaultMessage:
      'Downloading {version} · {received} of {total}. You can keep working.',
    description:
      'Text of the toast shown while a Brick downloads. {received} and {total} are sizes, such as 504 MB',
  },
  brickDownloadDescriptionNoSize: {
    id: 'edit-section.brickDownloadDescriptionNoSize',
    defaultMessage: 'Downloading {version}. You can keep working.',
    description:
      'Text of the toast shown while a Brick downloads, before its size is known',
  },
  brickDownloadTitleNoVersion: {
    id: 'edit-section.brickDownloadTitleNoVersion',
    defaultMessage: 'Downloading {brickName}',
    description:
      'Title of the toast shown while a Brick with no versions, such as an Arduino Brick, downloads',
  },
  brickDownloadDescriptionNoVersion: {
    id: 'edit-section.brickDownloadDescriptionNoVersion',
    defaultMessage: '{received} of {total}. You can keep working.',
    description:
      'Same as edit-section.brickDownloadDescription for a Brick with no versions',
  },
  brickDownloadDescriptionNoVersionNoSize: {
    id: 'edit-section.brickDownloadDescriptionNoVersionNoSize',
    defaultMessage: 'You can keep working.',
    description:
      'Same as edit-section.brickDownloadDescriptionNoSize for a Brick with no versions',
  },
  brickDownloadProgress: {
    id: 'edit-section.brickDownloadProgress',
    defaultMessage: 'Downloading…',
    description: 'Label next to the percentage in the Brick download toast',
  },
  brickDownloadStop: {
    id: 'edit-section.brickDownloadStop',
    defaultMessage: 'Stop',
    description:
      'Menu item in the Brick download toast. It stops the download and adds nothing',
  },
});
