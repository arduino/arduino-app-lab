import {
  FileAdd as FileAddIcon,
  FolderAdd as FolderAddIcon,
  PlusSmall,
  UploadFolder,
  UploadLight,
} from '@cloud-editor-mono/images/assets/icons';
import { ReactElement } from 'react';

import { NullableRef } from '../../../../../../common/react';
import { useI18n } from '../../../../../../i18n/useI18n';
import {
  ButtonAppearance,
  ButtonSize,
  ButtonVariant,
} from '../../../../essential/button';
import {
  Menu,
  MenuButton,
  MenuItem,
  MenuSection,
  MenuSeparator,
  MenuTrigger,
} from '../../../../essential/menu';
import { FileTreeApi } from '../../../../file-tree';
import { messages as fileTreeMessages } from '../../../../file-tree/messages';

interface AddFileMenuProps {
  fileTreeRef: NullableRef<FileTreeApi>;
  isReadOnly: boolean;
  label: string;
  onOpenChange: (isOpen: boolean) => void;
}

export function AddFileMenu({
  fileTreeRef,
  isReadOnly,
  label,
  onOpenChange,
}: AddFileMenuProps): ReactElement {
  const { formatMessage } = useI18n();
  return (
    <MenuTrigger placement="bottom end" onOpenChange={onOpenChange}>
      <MenuButton
        size={ButtonSize.XXSmall}
        variant={ButtonVariant.Tertiary}
        appearance={ButtonAppearance.LowContrast}
        Icon={PlusSmall}
        label={label}
        disabled={isReadOnly}
      />
      <Menu size="small">
        <MenuSection>
          <MenuItem
            id="create-file"
            icon={FileAddIcon}
            onAction={(): void => fileTreeRef.current?.handleFileCreate()}
          >
            {formatMessage(fileTreeMessages.createFile)}
          </MenuItem>
          <MenuItem
            id="create-folder"
            icon={FolderAddIcon}
            onAction={(): void => fileTreeRef.current?.handleFolderCreate()}
          >
            {formatMessage(fileTreeMessages.createFolder)}
          </MenuItem>
        </MenuSection>
        <MenuSeparator />
        <MenuSection>
          <MenuItem
            id="import-file"
            icon={UploadLight}
            onAction={(): void => fileTreeRef.current?.handleResourceImport({})}
          >
            {formatMessage(fileTreeMessages.importFile)}
          </MenuItem>
          <MenuItem
            id="import-folder"
            icon={UploadFolder}
            onAction={(): void =>
              fileTreeRef.current?.handleResourceImport({
                isFolder: true,
              })
            }
          >
            {formatMessage(fileTreeMessages.importFolder)}
          </MenuItem>
        </MenuSection>
      </Menu>
    </MenuTrigger>
  );
}
