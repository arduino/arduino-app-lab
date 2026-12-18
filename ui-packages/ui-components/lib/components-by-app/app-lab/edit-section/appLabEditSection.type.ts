import {
  LspReferenceRow,
  LspReferencesPanelActions,
  LspReferencesResult,
} from '@cloud-editor-mono/ide-toolkit/lib/code-mirror/extensions/lsp/lsp-references/lsp-references-types';
import {
  AppBrickListItem,
  AppDetailedInfo,
  BrickCreateUpdateRequest,
  BrickListItem,
} from '@cloud-editor-mono/infrastructure';
import { ReactElement } from 'react';

import {
  ConfigureAppBrickDialogLogic,
  DeleteAppBrickDialogLogic,
  ImportResourceLogic,
} from '../../../dialogs';
import { CustomBrickDialogLogic } from '../../../dialogs/app-lab/custom-brick-dialog/CustomBrickDialog';
import {
  ConflictType,
  DuplicateFileDialogLogic,
  OnDuplicateConflictParams,
} from '../../../dialogs/app-lab/duplicate-file-dialog/types';
import {
  InstallBrickDialogBrick,
  InstallBrickDialogLogic,
} from '../../../dialogs/app-lab/install-brick-dialog/InstallBrickDialog';
import { SnackbarProps } from '../../../snackbar';
import { SelectableFileData } from '../../shared';
import { AppsSection } from '../app-detail';
import { BrickDetailLogic } from '../brick-detail';
import { AppLabEditorPanelLogic } from '../editor-panel';
import { TreeNode } from '../file-tree';
import { MultipleConsolePanelLogic } from '../multiple-console-panel';
import { SearchInFilesLogic } from '../search-in-files/searchInFiles.type';
import { EditorBricksPanelLogic } from './sub-components/editor-catalogue/editor-bricks-panel/EditorBricksPanel';
import { EditorSketchLibrariesPanelLogic } from './sub-components/editor-catalogue/editor-sketch-libraries-panel/EditorSketchLibrariesPanel';

export type SendAppLabNotification = (
  props: Omit<SnackbarProps, 'onClose' | 'toastId'> & { duration?: number },
) => void;

// A drop reads only the id, so an App Brick and a catalogue Brick can both be
// dragged into the editor.
export type DraggedBrick = Pick<AppBrickListItem | BrickListItem, 'id'>;

// The Brick version an App uses, from the versions API (dev builds only today).
export interface AppBrickVersionInfo {
  // undefined: the Brick has no releases, such as an Arduino Brick.
  version?: string;
  isInstalled: boolean;
  // The author removed the version from the index; it is still on the board.
  // false when the author removed the whole Brick: its notice says so.
  isOrphan?: boolean;
}

export interface BrickInstallProgress {
  receivedBytes: number;
  totalBytes: number;
}

// Installs one version of a Brick on the board, the latest when version is
// undefined. Rejects with an error named AbortError when options.signal aborts.
export type InstallBrick = (
  brickId: string,
  version: string | undefined,
  options?: {
    onProgress?: (progress: BrickInstallProgress) => void;
    signal?: AbortSignal;
  },
) => Promise<void>;

// installedVersion: the version Add installed first, named in the snackbar.
export type AddAppBrick = (
  brickId: string,
  params?: BrickCreateUpdateRequest,
  isCustom?: boolean,
  installedVersion?: string,
) => Promise<boolean>;

// A Brick that Add is installing on the board before it adds it.
export interface BrickDownload {
  brick: InstallBrickDialogBrick;
  // undefined until the first progress report.
  progress?: BrickInstallProgress;
}

export interface AppBrickActions {
  addBrick: (brickId: string) => Promise<void>;
  pendingBrickIds: string[];
  downloads: BrickDownload[];
  stopDownload: (brickId: string) => void;
  installBrickDialogLogic: InstallBrickDialogLogic;
  configuringBrickId?: string;
  closeBrickConfiguration: () => void;
  createAppBrickDialogLogic: CustomBrickDialogLogic;
  openCreateAppBrickDialog: () => void;
  deleteAppBrickDialogLogic: DeleteAppBrickDialogLogic;
  openDeleteAppBrickDialog: (brick: AppBrickListItem) => void;
  renameAppBrickDialogLogic: CustomBrickDialogLogic;
  openRenameAppBrickDialog: (brick: AppBrickListItem) => void;
}

export type AppLabEditSectionLogic = () => {
  app: AppDetailedInfo | undefined;
  appBricks: AppBrickListItem[] | undefined;
  bricks: BrickListItem[] | undefined;
  // By Brick ID. Missing: the Files Bricks group shows the catalogue version.
  appBrickVersions?: Record<string, AppBrickVersionInfo>;
  appBrickActions: AppBrickActions;
  // Named in the tooltip of a Brick whose version is not on the board.
  boardName?: string;
  editorBricksPanelLogic: EditorBricksPanelLogic;
  editorSketchLibrariesPanelLogic: EditorSketchLibrariesPanelLogic;
  appLibraries?: Array<{ id: string; version: string }>;
  section: AppsSection;
  fileTree?: TreeNode[];
  selectedFile?: SelectableFileData;
  selectedNode?: TreeNode;
  selectedFolder?: TreeNode;
  defaultOpenFoldersState: { [key: string]: boolean } | undefined;
  setSelectedFile: (
    id: string | TreeNode | undefined,
    isPreview?: boolean,
    targetPanel?: 'A' | 'B',
  ) => void;
  setSelectedFolder: (node: TreeNode | undefined) => void;
  openFilesFolder: () => void;
  openExternal: () => void;
  openExternalLink: (url: string) => void;
  addFileHandler: (path: string) => Promise<void>;
  renameFileHandler: (
    path: string,
    newName: string,
    appendExt?: boolean,
    nodeType?: 'file' | 'folder',
  ) => Promise<void>;
  deleteFileHandler: (
    path: string,
    nodeType?: 'file' | 'folder',
  ) => Promise<void>;
  moveFileHandler: (
    fromPath: string,
    toPath: string,
    nodeType?: 'file' | 'folder',
    filesToUpdate?: Array<{ oldPath: string; newPath: string }>,
  ) => Promise<void>;
  deleteSketchLibrary: (id: string, version: string) => Promise<boolean>;
  addFolderHandler: (path: string) => Promise<void>;
  addAppBrick: AddAppBrick;
  deleteAppBrick(brickId: string): Promise<boolean>;
  updateAppBrick(
    brickId: string,
    params: BrickCreateUpdateRequest,
  ): Promise<boolean>;
  addAppCustomBrick: (
    appId: string,
    params: {
      name: string;
      description?: string;
    },
  ) => Promise<{ id: string } | undefined>;
  renameAppCustomBrick(
    brickId: string,
    params: { name: string },
  ): Promise<boolean>;
  renderIcon: (node: TreeNode) => ReactElement;
  appLabEditorPanelLogic: AppLabEditorPanelLogic;
  brickDetailLogic: BrickDetailLogic;
  configureAppBrickDialogLogic: ConfigureAppBrickDialogLogic;
  updateOpenFile?: (currFileId: string, nextFileId: string) => void;
  multipleConsolePanelLogic: MultipleConsolePanelLogic;
  onDuplicateConflict?: (params: OnDuplicateConflictParams) => void;
  duplicateFileDialogLogic?: DuplicateFileDialogLogic;
  importFileDialogLogic: ImportResourceLogic;
  openImportFileDialog: (params: { path?: string; isFolder?: boolean }) => void;
  /**
   * Called when the user attempts to move (within the file tree) a node
   * that the Arduino App specification protects. Consumers wire this to
   * a notification (“file cannot be moved…”). The drop is bailed before
   * any rename request reaches the backend.
   */
  onMoveBlocked?: (node: TreeNode) => void;
  onDragOverFolderChange: (path: string) => void;
  /** See `FileTreeProps.onFolderExpand`. */
  onFolderExpand?: (path: string, isOpen: boolean) => void;
  /** See `FileTreeProps.checkPathConflict`. */
  checkPathConflict: (
    toPath: string,
    nodeType: 'file' | 'folder',
  ) => Promise<{ hasDuplicate: boolean; conflictType: ConflictType }>;
  /** See `FileTreeProps.closeFolder`. */
  closeFolder?: { path: string; seq: number };
  /** See `FileTreeProps.renamedFolder`. */
  renamedFolder?: { from: string; to: string; seq: number };
  sendAppLabNotification: SendAppLabNotification;
  lspReferencesResult?: LspReferencesResult | null;
  lspGoToReference?: (row: LspReferenceRow) => void;
  /**
   * The app has `sketch/sketch.ino` and `sketch/sketch.yaml`. `undefined`
   * while that cannot be told: a listing still loading or failed.
   */
  hasSketch?: boolean;
  /** The board is reachable and has no internet. */
  boardOffline: boolean;
  boardType?: string;
  /** Creates whatever of the sketch folder and its two files is missing. */
  addSketch: () => void;
  openNetworkSettings: () => void;
  /** Checks the board's internet connection again and reloads the Brick details. */
  retryBrickDetail?: () => void;
  /** Optional: without it the sidebar has no Search in files view. */
  searchInFilesLogic?: SearchInFilesLogic;
  /** Changes when the host asks for the search view (⇧⌘F, the editor's context menu). */
  searchInFilesRequest?: number;
} & Pick<LspReferencesPanelActions, 'closeLspReferences'>;

export type EditorSidebarLogic = () => {
  app: AppDetailedInfo | undefined;
  appBricks: AppBrickListItem[] | undefined;
  bricks: BrickListItem[] | undefined;
  // By Brick ID. Missing: the Files Bricks group shows the catalogue version.
  appBrickVersions?: Record<string, AppBrickVersionInfo>;
  // Named in the tooltip of a Brick whose version is not on the board.
  boardName?: string;
  editorBricksPanelLogic: EditorBricksPanelLogic;
  editorSketchLibrariesPanelLogic: EditorSketchLibrariesPanelLogic;
  appLibraries?: Array<{ id: string; version: string }>;
  section: AppsSection;
  fileTree?: TreeNode[];
  selectedFile?: SelectableFileData;
  selectedNode?: TreeNode;
  selectedFolder?: TreeNode;
  defaultOpenFoldersState: { [key: string]: boolean } | undefined;
  setSelectedFile: (
    id: string | TreeNode | undefined,
    isPreview?: boolean,
    targetPanel?: 'A' | 'B',
  ) => void;
  setSelectedFolder: (node: TreeNode | undefined) => void;
  openExternalLink: (url: string) => void;
  addFileHandler: (path: string) => Promise<void>;
  renameFileHandler: (
    path: string,
    newName: string,
    appendExt?: boolean,
    nodeType?: 'file' | 'folder',
  ) => Promise<void>;
  deleteFileHandler: (path: string) => Promise<void>;
  deleteSketchLibrary: (id: string, version: string) => Promise<boolean>;
  addFolderHandler: (path: string) => Promise<void>;
  addAppBrick(brickId: string): Promise<boolean>;
  deleteAppBrick(brickId: string): Promise<boolean>;
  updateAppBrick(
    brickId: string,
    params: BrickCreateUpdateRequest,
  ): Promise<boolean>;
  renderIcon: (node: TreeNode) => ReactElement;
  brickDetailLogic: BrickDetailLogic;
  configureAppBrickDialogLogic: ConfigureAppBrickDialogLogic;
  addAppCustomBrick: (
    appId: string,
    params: {
      name: string;
      description?: string;
    },
  ) => Promise<{ id: string } | undefined>;
  renameAppCustomBrick: (
    brickId: string,
    params: { name: string },
  ) => Promise<boolean>;
  moveFileHandler: (
    fromPath: string,
    toPath: string,
    nodeType?: 'file' | 'folder',
    filesToUpdate?: Array<{ oldPath: string; newPath: string }>,
  ) => Promise<void>;
  updateOpenFile?: (currFileId: string, nextFileId: string) => void;
  appLabEditorPanelLogic: AppLabEditorPanelLogic;
  onDuplicateConflict?: (params: OnDuplicateConflictParams) => void;
  duplicateFileDialogLogic?: DuplicateFileDialogLogic;
  importFileDialogLogic: ImportResourceLogic;
  openImportFileDialog: (params: { path?: string; isFolder?: boolean }) => void;
  /** See `AppLabEditSectionLogic.onMoveBlocked`. */
  onMoveBlocked?: (node: TreeNode) => void;
  onFileDragStart?: (nodes: TreeNode[]) => void;
  /**
   * Called when the user starts dragging a brick from the sidebar: a
   * `BrickItem` of the files panel or a row of the Bricks view. The drop
   * pipeline in `AppLabEditSection` reads this to route brick drops to
   * panel A / B (same hit-test as file-tree drops).
   */
  onBrickDragStart?: (brick: DraggedBrick) => void;
  onBrickDragEnd?: () => void;
  onDragOverFolderChange: (path: string) => void;
  /** See `FileTreeProps.onFolderExpand`. */
  onFolderExpand?: (path: string, isOpen: boolean) => void;
  /** See `FileTreeProps.checkPathConflict`. */
  checkPathConflict: (
    toPath: string,
    nodeType: 'file' | 'folder',
  ) => Promise<{ hasDuplicate: boolean; conflictType: ConflictType }>;
  /** See `FileTreeProps.closeFolder`. */
  closeFolder?: { path: string; seq: number };
  /** See `FileTreeProps.renamedFolder`. */
  renamedFolder?: { from: string; to: string; seq: number };
  sendAppLabNotification: SendAppLabNotification;
  /** See `AppLabEditSectionLogic.hasSketch`. */
  hasSketch?: boolean;
  boardOffline: boolean;
  boardType?: string;
  addSketch: () => void;
  openNetworkSettings: () => void;
  /** Optional: without it the sidebar has no Search in files view. */
  searchInFilesLogic?: SearchInFilesLogic;
  /** Changes when the host asks for the search view (⇧⌘F, the editor's context menu). */
  searchInFilesRequest?: number;
};
