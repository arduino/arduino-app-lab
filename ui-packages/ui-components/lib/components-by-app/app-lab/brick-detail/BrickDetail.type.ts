import {
  AppBrickDetails,
  BrickDetails,
} from '@cloud-editor-mono/infrastructure';

import { AddHuggingFaceModelDialogProps } from '../../../dialogs/app-lab/add-hugging-face-model-dialog/AddHuggingFaceModelDialog';
import { ConfigureAppBrickDialogLogic } from '../../../dialogs/app-lab/configure-app-brick-dialog/ConfigureAppBrickDialog';
import { TrainNewModelDialogProps } from '../../../dialogs/app-lab/train-new-model-dialog/TrainNewModelDialog';
import {
  BrickDetailModel,
  ModelDiskUsageWarning,
  ModelDownloadInfo,
} from '../ai-model/AiModel.type';
import { BrickExample } from './sub-components/tabs/examples-tab/ExamplesTab.type';

const BRICK_DETAIL_TAB_IDS = [
  'overview',
  'examples',
  'documentation',
  'aiModels',
  'versions',
] as const;

export type BrickDetailTabId = typeof BRICK_DETAIL_TAB_IDS[number];

export const isBrickDetailTabId = (value: unknown): value is BrickDetailTabId =>
  typeof value === 'string' &&
  (BRICK_DETAIL_TAB_IDS as readonly string[]).includes(value);

interface ConfigureBrickDialogProps {
  open: boolean;
  appId: string;
  setOpen: (open: boolean) => void;
  logic: ConfigureAppBrickDialogLogic;
  onOpenExternal: (url: string) => void;
}

export interface BrickVersionRow {
  version: string;
  // undefined: unknown, and the column is hidden.
  sizeBytes?: number;
  isInstalled: boolean;
  // The version an App on Latest runs: the newest one on the board, else the
  // newest release.
  isLatest: boolean;
  // The author removed the version from the index.
  isOrphan?: boolean;
  // Names of the Apps pinned to this version. undefined: unknown, and the
  // "Used by" column is hidden.
  pinnedBy?: string[];
  // Names of the Apps on Latest. Empty on every row but the latest.
  usedByLatest?: string[];
  // The Apps in pinnedBy and usedByLatest, counted by id: an App with no
  // name is missing from those lists but still uses the version.
  usedByAppCount?: number;
}

export type BrickVersionChoice =
  | { mode: 'latest' }
  | { mode: 'pinned'; version: string };

// The editor only: the version the open App uses.
export interface BrickAppVersionState {
  appName: string;
  isReadOnly: boolean;
  choice: BrickVersionChoice;
  // The version the choice resolves to: the pinned one, or the latest.
  usedVersion?: string;
  pin: (version: string) => Promise<void>;
  selectLatest: () => Promise<void>;
}

export interface BrickVersionsState {
  // false: an Arduino Brick. rows is empty, there is no Versions tab, and the
  // Brick cannot be installed or uninstalled.
  hasReleases: boolean;
  // Newest first.
  rows: BrickVersionRow[];
  isLoading: boolean;
  boardName?: string;
  // Versions being installed or downloaded.
  pendingVersions: string[];
  install: (version: string) => Promise<void>;
  // Rejects when the uninstall fails; the logic reports it.
  uninstall: (version: string) => Promise<void>;
  // undefined: the Brick cannot be uninstalled, e.g. an Arduino Brick.
  uninstallBrick?: () => Promise<void>;
  app?: BrickAppVersionState;
}

export type BrickDetailLogic = (brickId: string) => {
  brick?: BrickDetails;
  isBrickLoading: boolean;
  isCustomBrick: boolean;
  brickInstance?: AppBrickDetails;
  readme?: string | null;
  // The README comes from the internet and the computer has no connection.
  isReadmeOffline?: boolean;
  // The README comes from the internet and its download answered with an error.
  isReadmeError?: boolean;
  // The README is being downloaded from the internet.
  isReadmeLoading?: boolean;
  apiDocs?: string | null;
  examples?: BrickExample[] | null;
  models: BrickDetailModel[];
  readOnly: boolean;
  trainNewModelEnabled: boolean;
  addHuggingFaceModelEnabled: boolean;
  isReadOnlyApp: boolean;
  isLockedApp?: boolean;
  diskUsageWarning: (modelId: string) => ModelDiskUsageWarning | undefined;
  configureDialogProps?: ConfigureBrickDialogProps;
  trainNewModelDialogProps?: TrainNewModelDialogProps;
  onTrainNewModelClick: () => void;
  openExternalLink: (url: string) => void;
  downloadEIModel: (projectId: string, impulseId: string) => Promise<void>;
  downloadGenericModel: (modelId: string) => Promise<void>;
  cancelModelDownload: (modelId: string) => void;
  removeModel: (modelId: string, isForced?: boolean) => Promise<void>;
  openModelPage: (modelId: string, impulseId?: string) => void;
  getDownloadInfo: (modelId: string) => ModelDownloadInfo | undefined;
  updateModelInUse: (modelId: string) => Promise<void>;
  isModelUninstalling: (modelId: string) => boolean;
  isModelInstalledInApp: (model: BrickDetailModel) => boolean;
  addHuggingFaceModelDialogProps?: AddHuggingFaceModelDialogProps;
  // The version in the Bricks list (LIST_BRICKS), until the details API sends one.
  version?: string;
  // undefined: the host has no versions API, and the Versions tab is hidden.
  versions?: BrickVersionsState;
};
