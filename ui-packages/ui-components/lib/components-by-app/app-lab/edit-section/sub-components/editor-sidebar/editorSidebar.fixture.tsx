import { vi } from 'vitest';

import { ImportStatus } from '../../../../../dialogs/app-lab/import-resource-dialog/ImportResourceDialog.type';
import { FileNode } from '../../../file-tree';
import {
  AppBrickActions,
  EditorSidebarLogic,
} from '../../appLabEditSection.type';

export type EditorSidebarState = ReturnType<EditorSidebarLogic>;

export const selectedFile: FileNode = {
  name: 'main.py',
  path: 'main.py',
  type: 'file',
  extension: 'py',
  mimeType: 'text/x-python',
};

export const createState = (
  overrides: Partial<EditorSidebarState> = {},
): EditorSidebarState => ({
  app: undefined,
  appBricks: [],
  bricks: [],
  editorBricksPanelLogic: () => ({
    searchBarProps: { placeholder: 'Search', onSearch: vi.fn() },
    query: '',
    added: [],
    available: [
      { id: 'camera', name: 'Camera', description: 'Capture images' },
    ],
    isPending: false,
    isError: false,
    retry: vi.fn(),
  }),
  editorSketchLibrariesPanelLogic: () => ({
    searchBarProps: {
      placeholder: 'Search',
      onSearch: vi.fn(),
      showSort: false,
    },
    query: '',
    installed: [],
    available: [],
    core: [],
    coreLibraryIds: new Set(),
    isPending: false,
    isError: false,
    retry: vi.fn(),
    appLibrariesById: {},
    addSketchLibrary: vi.fn(),
    deleteSketchLibrary: vi.fn(),
    openExternalLink: vi.fn(),
  }),
  section: 'my-apps',
  fileTree: [
    selectedFile,
    {
      name: 'README.md',
      path: 'README.md',
      type: 'file',
      extension: 'md',
      mimeType: 'text/markdown',
    },
  ],
  selectedNode: selectedFile,
  defaultOpenFoldersState: {},
  setSelectedFile: vi.fn(),
  setSelectedFolder: vi.fn(),
  openExternalLink: vi.fn(),
  addFileHandler: vi.fn(),
  renameFileHandler: vi.fn(),
  deleteFileHandler: vi.fn(),
  deleteSketchLibrary: vi.fn(),
  addFolderHandler: vi.fn(),
  addAppBrick: vi.fn(),
  deleteAppBrick: vi.fn(),
  updateAppBrick: vi.fn(),
  renderIcon: () => <svg />,
  brickDetailLogic: () => ({
    isBrickLoading: true,
    isCustomBrick: false,
    models: [],
    readOnly: false,
    trainNewModelEnabled: false,
    addHuggingFaceModelEnabled: false,
    isReadOnlyApp: false,
    diskUsageWarning: () => undefined,
    onTrainNewModelClick: vi.fn(),
    openExternalLink: vi.fn(),
    downloadEIModel: vi.fn(),
    downloadGenericModel: vi.fn(),
    removeModel: vi.fn(),
    cancelModelDownload: vi.fn(),
    openModelPage: vi.fn(),
    getDownloadInfo: () => undefined,
    updateModelInUse: vi.fn(),
    isModelUninstalling: () => false,
    isModelInstalledInApp: () => false,
  }),
  configureAppBrickDialogLogic: () => ({ confirmAction: vi.fn() }),
  addAppCustomBrick: vi.fn(),
  renameAppCustomBrick: vi.fn(),
  moveFileHandler: vi.fn(),
  appLabEditorPanelLogic: () => ({
    editorPanelLogic: vi.fn(),
    getKeywords: () => undefined,
    onCopyCode: vi.fn(),
    openFiles: [],
    readOnly: false,
  }),
  importFileDialogLogic: () => ({
    open: false,
    status: ImportStatus.Idle,
    type: 'file',
    onOpenChange: vi.fn(),
    startImport: vi.fn(),
  }),
  openImportFileDialog: vi.fn(),
  onDragOverFolderChange: vi.fn(),
  checkPathConflict: vi.fn(),
  sendAppLabNotification: vi.fn(),
  hasSketch: true,
  boardOffline: false,
  addSketch: vi.fn(),
  openNetworkSettings: vi.fn(),
  ...overrides,
});

// Every dialog closed and every action a mock, for tests of the sidebar alone.
export const createAppBrickActions = (
  overrides: Partial<AppBrickActions> = {},
): AppBrickActions => ({
  addBrick: vi.fn(),
  pendingBrickIds: [],
  downloads: [],
  stopDownload: vi.fn(),
  installBrickDialogLogic: () => ({
    brick: null,
    open: false,
    onOpenChange: vi.fn(),
    confirmAction: vi.fn(),
  }),
  closeBrickConfiguration: vi.fn(),
  createAppBrickDialogLogic: () => ({
    open: false,
    onOpenChange: vi.fn(),
    confirmAction: vi.fn(),
  }),
  openCreateAppBrickDialog: vi.fn(),
  deleteAppBrickDialogLogic: () => ({
    brick: null,
    open: false,
    onOpenChange: vi.fn(),
    confirmAction: vi.fn(),
  }),
  openDeleteAppBrickDialog: vi.fn(),
  renameAppBrickDialogLogic: () => ({
    open: false,
    onOpenChange: vi.fn(),
    confirmAction: vi.fn(),
    isRename: true,
  }),
  openRenameAppBrickDialog: vi.fn(),
  ...overrides,
});
