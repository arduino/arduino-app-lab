import { AppInfo } from '@cloud-editor-mono/infrastructure';
import {
  CreateAppDialogLogic,
  DeleteAppDialogLogic,
  ExportAppDialogLogic,
  ReleaseInfoDialogLogic,
  RenameAppDialogLogic,
  SnackbarProps,
} from '@cloud-editor-mono/ui-components/lib/components-by-app/app-lab';

export interface AppActions {
  onRename: (app: AppInfo) => void;
  onDuplicate: (app: AppInfo) => void;
  onExport: (app: AppInfo) => void;
  onCreateRelease: (app: AppInfo) => void;
  createReleaseDisabledReason: (app: AppInfo) => string | undefined;
  onReleaseInfo: (app: AppInfo) => void;
  onSetAsDefault: (app: AppInfo) => void;
  onDelete: (app: AppInfo) => void;
}

export interface UseAppListLogic {
  apps: AppInfo[];
  isLoading: boolean;
  openCreateAppDialog: () => void;
  openImportAppDialog: () => void;
  importedAppId?: string;
  resetImportedAppId: () => void;
  sendNotification: (props: Omit<SnackbarProps, 'onClose' | 'toastId'>) => void;
  appActions: AppActions;
  deleteAppDialogLogic: DeleteAppDialogLogic;
  duplicateAppDialogLogic: CreateAppDialogLogic;
  renameAppDialogLogic: RenameAppDialogLogic;
  exportAppDialogLogic: ExportAppDialogLogic;
  releaseInfoDialogLogic: ReleaseInfoDialogLogic;
  defaultApp?: AppInfo;
  handleAppClick: (appId: string) => void;
}
