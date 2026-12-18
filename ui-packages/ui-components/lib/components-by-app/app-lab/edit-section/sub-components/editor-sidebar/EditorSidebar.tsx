import { useI18n } from '@cloud-editor-mono/ui-components/lib/components-by-app/app-lab';
import { ReactElement } from 'react';

import { getShortcutCommand } from '../../../../../common/utils/utils';
import { SearchInFiles } from '../../../search-in-files/SearchInFiles';
import styles from '../../app-lab-edit-section.module.scss';
import {
  AppBrickActions,
  EditorSidebarLogic,
} from '../../appLabEditSection.type';
import { messages } from '../../messages';
import { EditorActivityBar } from '../editor-activity-bar/EditorActivityBar';
import { EditorBricksPanel } from '../editor-catalogue/editor-bricks-panel/EditorBricksPanel';
import { EditorSketchLibrariesPanel } from '../editor-catalogue/editor-sketch-libraries-panel/EditorSketchLibrariesPanel';
import { EditorFilesPanel } from '../editor-files-panel/EditorFilesPanel';
import { EditorSidebarDialogs } from './EditorSidebarDialogs';
import { useEditorSidebarPanels } from './useEditorSidebarPanels';
import { useSketchLibrariesPopover } from './useSketchLibrariesPopover';

const shortcutCommand = getShortcutCommand();
// ⇧⌘F on a Mac, Ctrl+⇧+F elsewhere, as the editor context menu writes it.
const SEARCH_IN_FILES_SHORTCUT =
  shortcutCommand === '⌘' ? '⇧⌘F' : `${shortcutCommand}⇧+F`;

interface EditorSidebarProps {
  logic: EditorSidebarLogic;
  // Shared with the Brick header in the editor, so both show the same
  // pending Bricks and open the same dialogs.
  appBrickActions: AppBrickActions;
  isCollapsed: boolean;
  toggleCollapsed: () => void;
}

export const EditorSidebar = ({
  logic,
  appBrickActions,
  isCollapsed,
  toggleCollapsed,
}: EditorSidebarProps): ReactElement => {
  const state = logic();
  const {
    app,
    appBricks,
    bricks,
    section,
    openExternalLink,
    editorSketchLibrariesPanelLogic,
    editorBricksPanelLogic,
    setSelectedFile,
    selectedFile,
    onBrickDragStart,
    onBrickDragEnd,
    configureAppBrickDialogLogic,
    appLabEditorPanelLogic,
    duplicateFileDialogLogic,
    importFileDialogLogic,
    hasSketch,
    boardOffline,
    boardType,
    addSketch,
    openNetworkSettings,
    searchInFilesLogic,
    searchInFilesRequest,
  } = state;

  const isRelease = app?.release === true;
  const isReadOnly = isRelease || section !== 'my-apps';
  const readOnlyMessage = isRelease
    ? messages.releaseReadonly
    : messages.exampleReadonly;
  const { openFiles } = appLabEditorPanelLogic();

  const { formatMessage } = useI18n();
  const {
    isPanelActive,
    isPanelOpen,
    openFilesPanel,
    openBricksPanel,
    openSketchLibrariesPanel,
    openSearchPanel,
    collapsedGroups,
    toggleGroup,
  } = useEditorSidebarPanels({
    isCollapsed,
    toggleCollapsed,
    hasSketch,
    hasSearch: !!searchInFilesLogic,
    searchRequest: searchInFilesRequest,
  });

  const canAddSketchLibrary =
    !isReadOnly && hasSketch === true && !boardOffline;
  const sketchStateUnknown = !isReadOnly && hasSketch === undefined;
  const readOnlyLabel = formatMessage(readOnlyMessage);
  const bricksLabel = isReadOnly
    ? readOnlyLabel
    : formatMessage(messages.bricksLabel);
  const sketchLibrariesLabel = isReadOnly
    ? readOnlyLabel
    : formatMessage(messages.sketchLibrariesLabel);
  const addFileLabel = isReadOnly
    ? readOnlyLabel
    : formatMessage(messages.addFileButton);

  const sketchLibrariesPopover = useSketchLibrariesPopover({
    isReadOnly,
    hasSketch,
    boardOffline,
    boardType,
    addSketch,
    openNetworkSettings,
  });

  const sketchLibrariesButtonProps = {
    label: sketchLibrariesLabel,
    onClick: openSketchLibrariesPanel,
    isSelected: isPanelActive('sketchLibraries'),
    disabled: isReadOnly,
    unavailable: sketchStateUnknown,
    popover: sketchLibrariesPopover,
  };

  const {
    addBrick,
    pendingBrickIds,
    downloads,
    installBrickDialogLogic,
    configuringBrickId,
    closeBrickConfiguration,
    createAppBrickDialogLogic,
    openCreateAppBrickDialog,
    deleteAppBrickDialogLogic,
    openDeleteAppBrickDialog,
    renameAppBrickDialogLogic,
    openRenameAppBrickDialog,
  } = appBrickActions;

  const brickActions = {
    openBricksPanel,
    openCreateAppBrickDialog,
    openDeleteAppBrickDialog,
    openRenameAppBrickDialog,
  };

  const configureProps = {
    open: !!configuringBrickId,
    setOpen: closeBrickConfiguration,
    appId: app?.id ?? '',
    brickId: configuringBrickId,
    logic: configureAppBrickDialogLogic,
    onOpenExternal: openExternalLink,
  };
  const bricksPanelProps = {
    logic: editorBricksPanelLogic,
    selectedBrickId: selectedFile?.fileId,
    onSelectBrick: (brick: NonNullable<typeof bricks>[number]): void =>
      setSelectedFile(brick.id, true),
    onOpenBrick: (brick: NonNullable<typeof bricks>[number]): void =>
      setSelectedFile(brick.id),
    onBrickDragStart,
    onBrickDragEnd,
    onAddBrick: (brick: NonNullable<typeof bricks>[number]): void => {
      if (brick.id) {
        void addBrick(brick.id);
      }
    },
    onRemoveBrick: (brick: NonNullable<typeof bricks>[number]): void => {
      const appBrick = appBricks?.find((item) => item.id === brick.id);
      if (appBrick) {
        openDeleteAppBrickDialog(appBrick);
      }
    },
    onCreateBrick: openCreateAppBrickDialog,
    pendingBrickIds,
    downloadingBrickIds: downloads.map((download) => download.brick.id),
    isReadOnly,
    isBoardOffline: boardOffline,
  };

  return (
    <>
      <EditorSidebarDialogs
        createAppBrickDialogLogic={createAppBrickDialogLogic}
        deleteAppBrickDialogLogic={deleteAppBrickDialogLogic}
        renameAppBrickDialogLogic={renameAppBrickDialogLogic}
        installBrickDialogLogic={installBrickDialogLogic}
        configureProps={configureProps}
        importFileDialogLogic={importFileDialogLogic}
        duplicateFileDialogLogic={duplicateFileDialogLogic}
      />

      <div className={styles['sidebar']}>
        <EditorActivityBar
          isCollapsed={isCollapsed}
          isFilesPanelActive={isPanelActive('files')}
          isBricksPanelActive={isPanelActive('bricks')}
          onToggleCollapsed={toggleCollapsed}
          onOpenFilesPanel={openFilesPanel}
          onOpenBricksPanel={openBricksPanel}
          bricksDisabled={isReadOnly}
          bricksLabel={bricksLabel}
          sketchLibrariesButtonProps={sketchLibrariesButtonProps}
          search={
            searchInFilesLogic && {
              label: formatMessage(messages.searchView, {
                shortcut: SEARCH_IN_FILES_SHORTCUT,
              }),
              isPanelActive: isPanelActive('search'),
              onOpenPanel: openSearchPanel,
            }
          }
        />
        {isPanelOpen('search') && searchInFilesLogic && (
          <div className={styles['search-panel']}>
            <SearchInFiles
              logic={searchInFilesLogic}
              focusRequest={searchInFilesRequest}
            />
          </div>
        )}
        {isPanelOpen('files') && (
          <EditorFilesPanel
            state={state}
            isReadOnly={isReadOnly}
            addFileLabel={addFileLabel}
            canAddSketchLibrary={canAddSketchLibrary}
            sketchLibrariesButtonProps={sketchLibrariesButtonProps}
            openFiles={openFiles}
            brickActions={brickActions}
            openSketchLibrariesPanel={openSketchLibrariesPanel}
            collapsedGroups={collapsedGroups}
            onToggleGroup={toggleGroup}
          />
        )}
        {isPanelOpen('bricks') && <EditorBricksPanel {...bricksPanelProps} />}
        {isPanelOpen('sketchLibraries') && (
          <EditorSketchLibrariesPanel
            logic={editorSketchLibrariesPanelLogic}
            isReadOnly={!canAddSketchLibrary}
            boardType={boardType}
          />
        )}
      </div>
    </>
  );
};
