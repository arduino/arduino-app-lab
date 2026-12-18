import { PlusSmall } from '@cloud-editor-mono/images/assets/icons';
import { ReactElement, useState } from 'react';

import { DeleteSketchLibraryDialog } from '../../../../../../dialogs/app-lab/delete-sketch-library-dialog/DeleteSketchLibraryDialog';
import { useI18n } from '../../../../../../i18n/useI18n';
import { XXSmall } from '../../../../../../typography';
import { ButtonSize, ButtonVariant } from '../../../../essential/button';
import { LibraryItem } from '../../../../library-item';
import styles from '../../../app-lab-edit-section.module.scss';
import { messages } from '../../../messages';
import { SketchLibrariesButton } from '../../sketch-libraries-button/SketchLibrariesButton';
import type { EditorFilesPanelProps } from '../EditorFilesPanel';
import {
  GroupContextMenuAction,
  GroupContextMenuArea,
} from '../group-context-menu-area/GroupContextMenuArea';
import { GroupHeader } from '../group-header/GroupHeader';

type SketchLibrariesGroupProps = Pick<
  EditorFilesPanelProps,
  | 'state'
  | 'isReadOnly'
  | 'canAddSketchLibrary'
  | 'sketchLibrariesButtonProps'
  | 'openSketchLibrariesPanel'
  | 'collapsedGroups'
  | 'onToggleGroup'
>;

type LibraryRef = { id: string; version: string };

export function SketchLibrariesGroup({
  state,
  isReadOnly,
  canAddSketchLibrary,
  sketchLibrariesButtonProps,
  openSketchLibrariesPanel,
  collapsedGroups,
  onToggleGroup,
}: SketchLibrariesGroupProps): ReactElement {
  const { formatMessage } = useI18n();
  const { sketchLibraries: isCollapsed } = collapsedGroups;
  const { app, deleteSketchLibrary } = state;
  const [libraryToDelete, setLibraryToDelete] = useState<LibraryRef>();
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const label = formatMessage(messages.sketchLibrariesLabel);
  const actions: GroupContextMenuAction[] = [];
  const addSketchLibraryLabel = isReadOnly
    ? sketchLibrariesButtonProps.label
    : formatMessage(messages.addSketchLibraryButton);
  const addSketchLibraryButtonProps = {
    ...sketchLibrariesButtonProps,
    label: addSketchLibraryLabel,
    Icon: PlusSmall,
    variant: ButtonVariant.Tertiary,
    size: ButtonSize.XXSmall,
    isSelected: false,
  };

  const openDeleteDialog = (library: LibraryRef): void => {
    setLibraryToDelete(library);
    setIsDeleteDialogOpen(true);
  };

  const confirmDelete = (): Promise<boolean> => {
    if (!isDeleteDialogOpen || !libraryToDelete) {
      return Promise.resolve(false);
    }
    return deleteSketchLibrary(libraryToDelete.id, libraryToDelete.version);
  };

  if (canAddSketchLibrary) {
    actions.push({
      id: 'add-sketch-library',
      label: formatMessage(messages.addSketchLibraryButton),
      onAction: openSketchLibrariesPanel,
    });
  }

  return (
    <div className={styles['app-libraries']}>
      <GroupHeader
        label={label}
        isCollapsed={isCollapsed}
        onToggle={(): void => onToggleGroup('sketchLibraries')}
      >
        <SketchLibrariesButton {...addSketchLibraryButtonProps} />
      </GroupHeader>
      {!isCollapsed && (
        <GroupContextMenuArea label={label} actions={actions}>
          <SketchLibrariesContent
            state={state}
            isReadOnly={isReadOnly}
            onDeleteLibrary={openDeleteDialog}
          />
        </GroupContextMenuArea>
      )}
      <DeleteSketchLibraryDialog
        libraryName={libraryToDelete?.id}
        appName={app?.name}
        open={isDeleteDialogOpen}
        onOpenChange={setIsDeleteDialogOpen}
        confirmAction={confirmDelete}
      />
    </div>
  );
}

type SketchLibrariesContentProps = Pick<
  SketchLibrariesGroupProps,
  'state' | 'isReadOnly'
> & {
  onDeleteLibrary: (library: LibraryRef) => void;
};

function SketchLibrariesContent({
  state,
  isReadOnly,
  onDeleteLibrary,
}: SketchLibrariesContentProps): ReactElement {
  const { appLibraries } = state;
  const { formatMessage } = useI18n();

  if (!appLibraries?.length) {
    return (
      <XXSmall className={styles['app-empty']} truncate>
        {formatMessage(messages.noSketchLibrariesAddedYet)}
      </XXSmall>
    );
  }

  return (
    <div className={styles['app-list']}>
      {appLibraries.map(({ id, version }) => {
        const onDelete = isReadOnly
          ? undefined
          : (): void => onDeleteLibrary({ id, version });

        return (
          <LibraryItem
            key={id}
            name={id}
            version={version}
            onDelete={onDelete}
          />
        );
      })}
    </div>
  );
}
