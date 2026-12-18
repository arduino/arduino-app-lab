import { ComponentProps, ReactElement } from 'react';

import {
  ConfigureAppBrickDialog,
  DeleteAppBrickDialog,
  DuplicateFileDialog,
  ImportResourceDialog,
  InstallBrickDialog,
} from '../../../../../dialogs/app-lab';
import { CustomBrickDialog } from '../../../../../dialogs/app-lab/custom-brick-dialog/CustomBrickDialog';
import {
  AppBrickActions,
  EditorSidebarLogic,
} from '../../appLabEditSection.type';

type EditorSidebarState = ReturnType<EditorSidebarLogic>;

interface EditorSidebarDialogsProps {
  createAppBrickDialogLogic: AppBrickActions['createAppBrickDialogLogic'];
  deleteAppBrickDialogLogic: AppBrickActions['deleteAppBrickDialogLogic'];
  renameAppBrickDialogLogic: AppBrickActions['renameAppBrickDialogLogic'];
  installBrickDialogLogic: AppBrickActions['installBrickDialogLogic'];
  configureProps: ComponentProps<typeof ConfigureAppBrickDialog>;
  importFileDialogLogic: EditorSidebarState['importFileDialogLogic'];
  duplicateFileDialogLogic: EditorSidebarState['duplicateFileDialogLogic'];
}

export const EditorSidebarDialogs = ({
  createAppBrickDialogLogic,
  deleteAppBrickDialogLogic,
  renameAppBrickDialogLogic,
  installBrickDialogLogic,
  configureProps,
  importFileDialogLogic,
  duplicateFileDialogLogic,
}: EditorSidebarDialogsProps): ReactElement => (
  <>
    <CustomBrickDialog logic={createAppBrickDialogLogic} />
    {configureProps.brickId && <ConfigureAppBrickDialog {...configureProps} />}
    <DeleteAppBrickDialog logic={deleteAppBrickDialogLogic} />
    <CustomBrickDialog logic={renameAppBrickDialogLogic} />
    <InstallBrickDialog logic={installBrickDialogLogic} />
    <ImportResourceDialog logic={importFileDialogLogic} />
    {duplicateFileDialogLogic && (
      <DuplicateFileDialog logic={duplicateFileDialogLogic} />
    )}
  </>
);
