import {
  setAiRuntimeService,
  setCodingAgentService,
  subscribeAgentGiveUp,
  subscribeAgentStream,
  subscribeSessionReads,
  subscribeWorkspaceAppForgotten,
  subscribeWorkspaceAppRenamed,
} from '@cloud-editor-mono/ai-assistant';
import {
  setAppUIService,
  setArduinoAppFilesService,
  setArduinoAuthService,
  setBoardService,
  setBrowserService,
  setClipboardService,
  setCloudConnectorService,
  setEdgeImpulseService,
  setFeatureFlagService,
  setFileOpenerService,
  setFlasherService,
  setLearnService,
  setLspService,
  setOrchestratorService,
  setSettingsService,
  setTerminalService,
  setUpdaterService,
  setWailsService,
} from '@cloud-editor-mono/domain/src/services/services-by-app/app-lab';

import * as StandaloneAiRuntimeService from './services/aiRuntimeService.impl.standalone';
import * as StandaloneAppUIService from './services/appUIService.impl.standalone';
import * as StandaloneArduinoAppFilesService from './services/arduinoAppFilesService.impl.standalone';
import * as StandaloneAuthService from './services/authService.impl.standalone';
import * as StandaloneBoardService from './services/boardService.impl.standalone';
import * as StandaloneBrowserService from './services/browserService.impl.standalone';
import * as StandaloneClipboardService from './services/clipboardService.impl.standalone';
import * as StandaloneCloudConnectorService from './services/cloudConnectorService.impl.standalone';
import * as StandaloneCodingAgentService from './services/codingAgentService.impl.standalone';
import * as StandaloneEdgeImpulseService from './services/edgeImpulseService.impl.standalone';
import * as FeatureFlagService from './services/featureFlagsService.impl.standalone';
import * as StandaloneFileOpenerService from './services/fileOpenerService.impl.standalone';
import * as StandaloneFlasherService from './services/flasherService.impl.standalone';
import * as StandaloneLearnService from './services/learnService.impl.standalone';
import * as StandaloneLspService from './services/lspService.impl.standalone';
import * as StandaloneOrchestratorService from './services/orchestratorService.impl.standalone';
import * as StandaloneSettingsService from './services/settingsService.impl.standalone';
import * as StandaloneTerminalService from './services/terminalService.impl.standalone';
import * as StandaloneUpdaterService from './services/updaterService.impl.standalone';
import * as StandaloneWailsService from './services/wailsService.impl.standalone';

export const injectDependencies = (): void => {
  setCloudConnectorService(StandaloneCloudConnectorService);
  setAppUIService(StandaloneAppUIService);
  setArduinoAppFilesService(StandaloneArduinoAppFilesService);
  setArduinoAuthService(StandaloneAuthService);
  setBoardService(StandaloneBoardService);
  setBrowserService(StandaloneBrowserService);
  setClipboardService(StandaloneClipboardService);
  setEdgeImpulseService(StandaloneEdgeImpulseService);
  setFeatureFlagService(FeatureFlagService);
  setFileOpenerService(StandaloneFileOpenerService);
  setFlasherService(StandaloneFlasherService);
  setLearnService(StandaloneLearnService);
  setLspService(StandaloneLspService);
  setOrchestratorService(StandaloneOrchestratorService);
  setSettingsService(StandaloneSettingsService);
  setTerminalService(StandaloneTerminalService);
  setUpdaterService(StandaloneUpdaterService);
  setWailsService(StandaloneWailsService);
  // AI Assistant: Wails-backed runtime + agent (ACP).
  setCodingAgentService(StandaloneCodingAgentService);
  setAiRuntimeService(StandaloneAiRuntimeService);
  // These run for the whole session, so a deleted app's chat is forgotten, a read failure stops
  // showing and an agent turn keeps building its thread with no agent UI mounted. The stream
  // subscription is the store's alone: two ChatPanels can be mounted at once, and one subscription
  // each doubled every update.
  subscribeWorkspaceAppForgotten();
  subscribeWorkspaceAppRenamed();
  subscribeSessionReads();
  subscribeAgentStream();
  // A give-up must reach the editor's docked panel too, with Agent Mode never opened.
  subscribeAgentGiveUp();
};
