import { AppDetailedInfo, AppStatus } from '@cloud-editor-mono/infrastructure';

export type RuntimeActionsLogic = () => {
  appId: string;
  appName?: string;
  appStatus: AppStatus;
  currentAction: Action | null;
  currentActionStatus: ActionStatus;
  openApp?: (app: AppDetailedInfo) => void;
  runApp: (appId: string) => void;
  stopApp: (appId: string, appStatus: AppStatus) => void;
  isBannerEnabled?: boolean;
  showStop?: boolean;
  reload?: {
    onReload: () => void;
  };
};

export interface RuntimeActionsProps {
  runtimeActionsLogic: RuntimeActionsLogic;
  runtimeDisable?: boolean;
}

export enum ActionStatus {
  Errored = 'errored',
  Succeeded = 'succeeded',
  Pending = 'pending',
  Idle = 'idle',
}

export enum Action {
  Run = 'run',
  Stop = 'stop',
  Logs = 'logs',
  Reload = 'reload',
}
