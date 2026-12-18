import { ComponentProps, ReactElement } from 'react';

import { FileTree } from '../../../file-tree';
import styles from '../../app-lab-edit-section.module.scss';
import {
  AppBrickActions,
  EditorSidebarLogic,
} from '../../appLabEditSection.type';
import { SketchLibrariesButton } from '../sketch-libraries-button/SketchLibrariesButton';
import { BricksGroup } from './bricks-group/BricksGroup';
import { FilesGroup } from './files-group/FilesGroup';
import { SketchLibrariesGroup } from './sketch-libraries-group/SketchLibrariesGroup';

export interface EditorFilesPanelProps {
  state: ReturnType<EditorSidebarLogic>;
  isReadOnly: boolean;
  addFileLabel: string;
  canAddSketchLibrary: boolean;
  sketchLibrariesButtonProps: ComponentProps<typeof SketchLibrariesButton>;
  openFiles: ComponentProps<typeof FileTree>['openFiles'];
  brickActions: Pick<
    AppBrickActions,
    | 'openCreateAppBrickDialog'
    | 'openDeleteAppBrickDialog'
    | 'openRenameAppBrickDialog'
  > & { openBricksPanel: () => void };
  openSketchLibrariesPanel: () => void;
  collapsedGroups: {
    bricks: boolean;
    sketchLibraries: boolean;
    files: boolean;
  };
  onToggleGroup: (
    group: keyof EditorFilesPanelProps['collapsedGroups'],
  ) => void;
}

export function EditorFilesPanel(props: EditorFilesPanelProps): ReactElement {
  const {
    state,
    isReadOnly,
    addFileLabel,
    canAddSketchLibrary,
    sketchLibrariesButtonProps,
    openFiles,
    brickActions,
    openSketchLibrariesPanel,
    collapsedGroups,
    onToggleGroup,
  } = props;

  return (
    <div className={styles['files-panel']}>
      <BricksGroup
        state={state}
        isReadOnly={isReadOnly}
        brickActions={brickActions}
        collapsedGroups={collapsedGroups}
        onToggleGroup={onToggleGroup}
      />
      <SketchLibrariesGroup
        state={state}
        isReadOnly={isReadOnly}
        canAddSketchLibrary={canAddSketchLibrary}
        sketchLibrariesButtonProps={sketchLibrariesButtonProps}
        openSketchLibrariesPanel={openSketchLibrariesPanel}
        collapsedGroups={collapsedGroups}
        onToggleGroup={onToggleGroup}
      />
      <FilesGroup
        state={state}
        isReadOnly={isReadOnly}
        addFileLabel={addFileLabel}
        canAddSketchLibrary={canAddSketchLibrary}
        openFiles={openFiles}
        brickActions={brickActions}
        openSketchLibrariesPanel={openSketchLibrariesPanel}
        collapsedGroups={collapsedGroups}
        onToggleGroup={onToggleGroup}
      />
    </div>
  );
}
