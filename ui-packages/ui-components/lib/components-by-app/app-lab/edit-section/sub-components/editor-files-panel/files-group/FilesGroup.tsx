import { BRICK_FILE_EXTENSION } from '@cloud-editor-mono/ide-toolkit/lib/editor-tabs-bar/EditorTabsBar.type';
import { ReactElement, useCallback, useRef } from 'react';
import { useMeasure } from 'react-use';

import { useI18n } from '../../../../../../i18n/useI18n';
import { FileTree, FileTreeApi } from '../../../../file-tree';
import styles from '../../../app-lab-edit-section.module.scss';
import { messages } from '../../../messages';
import { AddFileMenu } from '../add-file-menu/AddFileMenu';
import type { EditorFilesPanelProps } from '../EditorFilesPanel';
import { GroupHeader } from '../group-header/GroupHeader';

type FilesGroupProps = Pick<
  EditorFilesPanelProps,
  | 'state'
  | 'isReadOnly'
  | 'addFileLabel'
  | 'canAddSketchLibrary'
  | 'openFiles'
  | 'brickActions'
  | 'openSketchLibrariesPanel'
  | 'collapsedGroups'
  | 'onToggleGroup'
>;

export function FilesGroup({
  state,
  isReadOnly,
  addFileLabel,
  canAddSketchLibrary,
  openFiles,
  brickActions,
  openSketchLibrariesPanel,
  collapsedGroups,
  onToggleGroup,
}: FilesGroupProps): ReactElement {
  const {
    fileTree,
    selectedFile,
    selectedNode,
    selectedFolder,
    defaultOpenFoldersState,
    setSelectedFile,
    setSelectedFolder,
    addFileHandler,
    renameFileHandler,
    deleteFileHandler,
    addFolderHandler,
    moveFileHandler,
    updateOpenFile,
    renderIcon,
    onDuplicateConflict,
    duplicateFileDialogLogic,
    openImportFileDialog,
    hasSketch,
    addSketch,
    onFileDragStart,
    onMoveBlocked,
    onDragOverFolderChange,
    onFolderExpand,
    checkPathConflict,
    closeFolder,
    renamedFolder,
  } = state;
  const { openBricksPanel, openCreateAppBrickDialog } = brickActions;
  const { formatMessage } = useI18n();
  const [ref, { height }] = useMeasure<HTMLDivElement>();
  const fileTreeRef = useRef<FileTreeApi>(null);
  const { files: isCollapsed } = collapsedGroups;
  const isBricksSelected = selectedFile?.fileExtension === BRICK_FILE_EXTENSION;
  const onAddSketch = hasSketch === false ? addSketch : undefined;
  const onAddSketchLibrary = canAddSketchLibrary
    ? openSketchLibrariesPanel
    : undefined;
  const handleFileRename = useCallback(
    async (path: string, newName: string, nodeType?: 'file' | 'folder') => {
      await renameFileHandler(path, newName, false, nodeType);
    },
    [renameFileHandler],
  );
  const handleAddFileMenuOpenChange = (isOpen: boolean): void => {
    const shouldExpandFiles = isOpen && isCollapsed;
    if (shouldExpandFiles) {
      onToggleGroup('files');
    }
  };

  return (
    <div className={styles['app-files']}>
      <GroupHeader
        label={formatMessage(messages.filesLabel)}
        isCollapsed={isCollapsed}
        onToggle={(): void => onToggleGroup('files')}
      >
        <AddFileMenu
          fileTreeRef={fileTreeRef}
          isReadOnly={isReadOnly}
          label={addFileLabel}
          onOpenChange={handleAddFileMenuOpenChange}
        />
      </GroupHeader>

      {!isCollapsed && (
        <div ref={ref} className={styles['app-list']}>
          <FileTree
            ref={fileTreeRef}
            height={height}
            nodes={fileTree}
            selectedNode={selectedNode}
            selectedFolder={selectedFolder}
            selectedFileChange={setSelectedFile}
            onFolderSelect={setSelectedFolder}
            defaultOpenFoldersState={defaultOpenFoldersState}
            onFileCreate={addFileHandler}
            onFileRename={handleFileRename}
            onFileDelete={deleteFileHandler}
            onFileMove={moveFileHandler}
            onFolderCreate={addFolderHandler}
            onResourceImport={openImportFileDialog}
            isReadOnly={isReadOnly}
            isBricksSelected={isBricksSelected}
            renderNodeIcon={renderIcon}
            openFiles={openFiles}
            updateOpenFile={updateOpenFile}
            onDuplicateConflict={onDuplicateConflict}
            duplicateFileDialogLogic={duplicateFileDialogLogic}
            onAddBrick={openBricksPanel}
            onCreateBrick={openCreateAppBrickDialog}
            onAddSketch={onAddSketch}
            onAddSketchLibrary={onAddSketchLibrary}
            onFileDragStart={onFileDragStart}
            onMoveBlocked={onMoveBlocked}
            onDragOverFolderChange={onDragOverFolderChange}
            onFolderExpand={onFolderExpand}
            checkPathConflict={checkPathConflict}
            closeFolder={closeFolder}
            renamedFolder={renamedFolder}
          />
        </div>
      )}
    </div>
  );
}
