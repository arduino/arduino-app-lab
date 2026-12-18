import { ArduinoLogo } from '@cloud-editor-mono/images/assets/icons';
import {
  AppLabEditorPanel,
  Banner,
  BRICK_FILE_EXTENSION,
  isFileNode,
  LspReferencesPanel,
  MultipleConsolePanel,
  useI18n,
  WorkspaceLayout,
} from '@cloud-editor-mono/ui-components/lib/components-by-app/app-lab';
import clsx from 'clsx';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { EditorAppContext } from '../brick-detail/editorAppContext';
import type { TreeNode } from '../file-tree';
import styles from './app-lab-edit-section.module.scss';
import { toEditorAppBrickActions } from './appBrickActions';
import {
  AppLabEditSectionLogic,
  DraggedBrick,
  EditorSidebarLogic,
} from './appLabEditSection.type';
import FileTreeDropOverlay from './FileTreeDropOverlay';
import { GlobalDragPreview } from './GlobalDragPreview';
import { messages } from './messages';
import { BrickDownloadToasts } from './sub-components/brick-download-toasts/BrickDownloadToasts';
import { EditorSidebar } from './sub-components/editor-sidebar/EditorSidebar';

interface AppLabEditSectionProps {
  appLabEditSectionLogic: AppLabEditSectionLogic;
}

const AppLabEditSection: React.FC<AppLabEditSectionProps> = (
  props: AppLabEditSectionProps,
) => {
  const { appLabEditSectionLogic } = props;
  const {
    app,
    appBricks,
    bricks,
    appBrickVersions,
    appBrickActions,
    boardName,
    editorBricksPanelLogic,
    editorSketchLibrariesPanelLogic,
    appLibraries,
    section,
    fileTree,
    selectedFile,
    selectedNode,
    selectedFolder,
    defaultOpenFoldersState,
    setSelectedFile,
    setSelectedFolder,
    openExternalLink,
    addAppBrick,
    deleteAppBrick,
    updateAppBrick,
    addAppCustomBrick,
    addFileHandler,
    renameFileHandler,
    deleteFileHandler,
    moveFileHandler,
    deleteSketchLibrary,
    addFolderHandler,
    multipleConsolePanelLogic,
    renderIcon,
    appLabEditorPanelLogic,
    brickDetailLogic,
    configureAppBrickDialogLogic,
    updateOpenFile,
    renameAppCustomBrick,
    onDuplicateConflict,
    duplicateFileDialogLogic,
    importFileDialogLogic,
    openImportFileDialog,
    onMoveBlocked,
    onDragOverFolderChange,
    onFolderExpand,
    checkPathConflict,
    closeFolder,
    renamedFolder,
    sendAppLabNotification,
    lspReferencesResult,
    closeLspReferences,
    lspGoToReference,
    hasSketch,
    boardOffline,
    boardType,
    addSketch,
    openNetworkSettings,
    retryBrickDetail,
    searchInFilesLogic,
    searchInFilesRequest,
  } = appLabEditSectionLogic();

  const { lspState } = appLabEditorPanelLogic();
  const { formatMessage } = useI18n();

  const {
    addBrick,
    pendingBrickIds,
    downloads,
    stopDownload,
    openDeleteAppBrickDialog,
  } = appBrickActions;
  const downloadingBrickIds = useMemo(
    () => downloads.map((download) => download.brick.id),
    [downloads],
  );
  const isReadOnly = app?.release === true || section !== 'my-apps';
  const editorAppBrickActions = useMemo(
    () =>
      toEditorAppBrickActions({
        appName: app?.name,
        appBricks,
        isReadOnly,
        pendingBrickIds,
        downloadingBrickIds,
        addBrick,
        openDeleteAppBrickDialog,
        isBoardOffline: boardOffline,
        retryBrickDetail,
      }),
    [
      app?.name,
      appBricks,
      isReadOnly,
      pendingBrickIds,
      downloadingBrickIds,
      addBrick,
      openDeleteAppBrickDialog,
      boardOffline,
      retryBrickDetail,
    ],
  );

  const draggingFileNodesRef = useRef<TreeNode[] | null>(null);
  const onFileDragStart = useCallback((nodes: TreeNode[]): void => {
    draggingFileNodesRef.current = nodes;
  }, []);

  const draggingBrickRef = useRef<DraggedBrick | null>(null);
  const onBrickDragStart = useCallback((brick: DraggedBrick): void => {
    draggingBrickRef.current = brick;
  }, []);
  const onBrickDragEnd = useCallback((): void => {
    draggingBrickRef.current = null;
  }, []);

  // REFACTOR: should split this in different logics
  const editorSidebarLogic = useCallback<EditorSidebarLogic>(
    () => ({
      app,
      appBricks,
      bricks,
      appBrickVersions,
      boardName,
      editorBricksPanelLogic,
      editorSketchLibrariesPanelLogic,
      appLibraries,
      section,
      fileTree,
      selectedFile,
      selectedNode,
      selectedFolder,
      draggingFileNodesRef,
      defaultOpenFoldersState,
      setSelectedFile,
      setSelectedFolder,
      openExternalLink,
      addFileHandler,
      renameFileHandler,
      deleteFileHandler,
      deleteSketchLibrary,
      addFolderHandler,
      addAppBrick,
      deleteAppBrick,
      updateAppBrick,
      renderIcon,
      brickDetailLogic,
      configureAppBrickDialogLogic,
      addAppCustomBrick,
      renameAppCustomBrick,
      moveFileHandler,
      updateOpenFile,
      appLabEditorPanelLogic,
      onDuplicateConflict,
      duplicateFileDialogLogic,
      importFileDialogLogic,
      openImportFileDialog,
      onMoveBlocked,
      onFileDragStart,
      onBrickDragStart,
      onBrickDragEnd,
      onDragOverFolderChange,
      onFolderExpand,
      checkPathConflict,
      closeFolder,
      renamedFolder,
      sendAppLabNotification,
      hasSketch,
      boardOffline,
      boardType,
      addSketch,
      openNetworkSettings,
      searchInFilesLogic,
      searchInFilesRequest,
    }),
    [
      app,
      appBricks,
      bricks,
      appBrickVersions,
      boardName,
      editorBricksPanelLogic,
      editorSketchLibrariesPanelLogic,
      appLibraries,
      section,
      fileTree,
      selectedFile,
      selectedNode,
      selectedFolder,
      defaultOpenFoldersState,
      setSelectedFile,
      setSelectedFolder,
      openExternalLink,
      addFileHandler,
      renameFileHandler,
      deleteFileHandler,
      deleteSketchLibrary,
      addFolderHandler,
      addAppBrick,
      deleteAppBrick,
      updateAppBrick,
      renderIcon,
      brickDetailLogic,
      configureAppBrickDialogLogic,
      addAppCustomBrick,
      renameAppCustomBrick,
      moveFileHandler,
      updateOpenFile,
      appLabEditorPanelLogic,
      onDuplicateConflict,
      duplicateFileDialogLogic,
      importFileDialogLogic,
      openImportFileDialog,
      onMoveBlocked,
      onFileDragStart,
      onBrickDragStart,
      onBrickDragEnd,
      onDragOverFolderChange,
      onFolderExpand,
      checkPathConflict,
      closeFolder,
      renamedFolder,
      sendAppLabNotification,
      hasSketch,
      boardOffline,
      boardType,
      addSketch,
      openNetworkSettings,
      searchInFilesLogic,
      searchInFilesRequest,
    ],
  );

  const [isDragOver, setIsDragOver] = useState(false);
  const [dragPreview, setDragPreview] = useState<{
    nodes: TreeNode[];
    x: number;
    y: number;
  } | null>(null);
  const dragOverTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const editorRef = useRef<HTMLDivElement | null>(null);
  const [dragPointer, setDragPointer] = useState<{
    x: number;
    y: number;
  } | null>(null);

  useEffect(() => {
    const clearPreview = (): void => {
      // Don't clear the ref here - only clear the visual preview
      // The ref should only be cleared on dragend or drop
      setDragPreview(null);
    };

    const handleDragOver = (e: DragEvent): void => {
      const nodes = draggingFileNodesRef.current;
      if (!nodes || nodes.length === 0) return;
      setDragPreview({ nodes, x: e.clientX, y: e.clientY });
      if (dragOverTimerRef.current) clearTimeout(dragOverTimerRef.current);
      dragOverTimerRef.current = setTimeout(clearPreview, 150);
    };

    const handleDragEnd = (): void => {
      if (dragOverTimerRef.current) clearTimeout(dragOverTimerRef.current);
      clearPreview();
      draggingFileNodesRef.current = null;
      draggingBrickRef.current = null;
      setDragPointer(null);
      setIsDragOver(false);
    };

    // A row removed from the page during its drag gets no dragend here, so its
    // refs would outlive the drag. This capture listener runs before the new
    // row's own dragstart handler sets them again.
    const handleDragStart = (): void => {
      draggingFileNodesRef.current = null;
      draggingBrickRef.current = null;
    };

    document.addEventListener('dragstart', handleDragStart, true);
    document.addEventListener('dragover', handleDragOver, true);
    document.addEventListener('dragend', handleDragEnd, true);

    return () => {
      document.removeEventListener('dragstart', handleDragStart, true);
      document.removeEventListener('dragover', handleDragOver, true);
      document.removeEventListener('dragend', handleDragEnd, true);
      if (dragOverTimerRef.current) clearTimeout(dragOverTimerRef.current);
    };
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent): void => {
    if (draggingFileNodesRef.current || draggingBrickRef.current) {
      e.preventDefault();
      e.stopPropagation();
      setIsDragOver(true);
      setDragPointer({ x: e.clientX, y: e.clientY });
    }
  }, []);

  // CodeMirror ignores a cancelled dragover, so it draws no drop cursor for a
  // file or Brick drag. The file tree's react-dnd backend cancels any drop that
  // carries text before CodeMirror sees it, so a drop cursor drawn here would
  // stay in the code.
  const hideEditorDropCursor = useCallback((e: React.DragEvent): void => {
    if (draggingFileNodesRef.current || draggingBrickRef.current) {
      e.preventDefault();
    }
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent): void => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
    setDragPointer(null);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent): void => {
      setIsDragOver(false);
      setDragPointer(null);
      const nodes = draggingFileNodesRef.current;
      const brick = draggingBrickRef.current;
      draggingFileNodesRef.current = null;
      draggingBrickRef.current = null;
      if ((!nodes || nodes.length === 0) && !brick) return;
      e.preventDefault();
      e.stopPropagation();

      // Decide the target panel once for the whole drop so multi-file and
      // folder drops land together.
      const editorEl = e.currentTarget as HTMLElement;
      const rightPanelEl = editorEl.querySelector<HTMLElement>('#split-right');
      let targetPanel: 'A' | 'B' = 'A';
      if (rightPanelEl) {
        if (e.clientX >= rightPanelEl.getBoundingClientRect().left) {
          targetPanel = 'B';
        }
      } else {
        const rect = editorEl.getBoundingClientRect();
        // Must match FileTreeDropOverlay's CREATE_B_THRESHOLD.
        if (e.clientX - rect.left > rect.width * 0.7) {
          targetPanel = 'B';
        }
      }

      if (brick) {
        setSelectedFile(brick.id, false, targetPanel);
        return;
      }

      if (!nodes) return;
      nodes.forEach((node) => {
        if (isFileNode(node)) {
          setSelectedFile(node, false, targetPanel);
        } else {
          const getAllFilesInFolder = (folderNode: TreeNode): TreeNode[] => {
            const files: TreeNode[] = [];
            const traverse = (n: TreeNode): void => {
              if (isFileNode(n)) {
                files.push(n);
              } else if (n.children) {
                n.children.forEach(traverse);
              }
            };
            traverse(folderNode);
            return files;
          };

          getAllFilesInFolder(node).forEach((file) => {
            setSelectedFile(file, false, targetPanel);
          });
        }
      });
    },
    [setSelectedFile],
  );

  const editorHasOpenFile =
    (selectedNode && isFileNode(selectedNode)) ||
    selectedFile?.fileExtension === BRICK_FILE_EXTENSION;

  const showLspReferencesPanel =
    !!lspReferencesResult && !!closeLspReferences && !!lspGoToReference;

  return (
    <EditorAppContext.Provider value={editorAppBrickActions}>
      <WorkspaceLayout
        // Remount when the app loads, so per-app panel sizes are read at mount; not on its id, which an agent rename changes in place.
        key={app?.id ? 'loaded' : 'loading'}
        appId={app?.id}
        sideContent={(api): React.ReactNode => (
          <EditorSidebar
            isCollapsed={api.isCollapsed}
            toggleCollapsed={api.toggleCollapsed}
            logic={editorSidebarLogic}
            appBrickActions={appBrickActions}
          />
        )}
        referencesContent={
          showLspReferencesPanel ? (
            <LspReferencesPanel
              result={lspReferencesResult}
              onClose={closeLspReferences}
              onOpenRow={lspGoToReference}
            />
          ) : null
        }
        editorContent={
          <div
            ref={editorRef}
            className={styles['editor']}
            onDragOverCapture={hideEditorDropCursor}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            {editorHasOpenFile ? (
              <AppLabEditorPanel appLabEditorLogic={appLabEditorPanelLogic} />
            ) : (
              <div
                className={clsx(styles['empty-editor'], {
                  [styles['empty-editor--drag-over']]: isDragOver,
                })}
              >
                <ArduinoLogo />
              </div>
            )}
            {editorHasOpenFile && isDragOver && dragPointer && (
              <FileTreeDropOverlay
                containerRef={editorRef}
                pointer={dragPointer}
              />
            )}
            {lspState?.type === 'initializing' && (
              <Banner
                type="waiting"
                title={formatMessage(messages.lspBannerWaitingTitle)}
                description={formatMessage(
                  messages.lspBannerWaitingDescription,
                )}
              />
            )}
          </div>
        }
        consoleContent={(api): React.ReactNode => (
          <MultipleConsolePanel
            multipleConsolePanelLogic={multipleConsolePanelLogic}
            isCollapsed={api.isCollapsed}
            isCollapsedKnown={api.isCollapsedKnown}
            toggleCollapse={api.toggleCollapsed}
            isMaximized={api.isMaximized}
            onMaximize={api.toggleMaximize}
            onMinimize={api.toggleMaximize}
          />
        )}
      />
      {dragPreview && (
        <GlobalDragPreview
          nodes={dragPreview.nodes}
          x={dragPreview.x}
          y={dragPreview.y}
          renderIcon={renderIcon}
        />
      )}
      <BrickDownloadToasts downloads={downloads} onStop={stopDownload} />
    </EditorAppContext.Provider>
  );
};

export default AppLabEditSection;
