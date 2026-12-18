import { BRICK_NOT_INSTALLED } from '@cloud-editor-mono/infrastructure';
import { Key, useState } from 'react';
import { MessageDescriptor } from 'react-intl';
import { Item } from 'react-stately';

import { ConfigureAppBrickDialog } from '../../../dialogs/app-lab/configure-app-brick-dialog/ConfigureAppBrickDialog';
import { ArduinoLoader } from '../../../essential/loader';
import { Tabs } from '../../../essential/tab-list/Tabs';
import { useI18n } from '../../../i18n/useI18n';
import { formatBytes } from '../../../utils';
import styles from './brick-detail.module.scss';
import { BrickDetailLogic, BrickDetailTabId } from './BrickDetail.type';
import { useEditorAppContext } from './editorAppContext';
import { messages } from './messages';
import { BrickHeader } from './sub-components/brick-header/BrickHeader';
import {
  BrickReadmeUnavailable,
  BrickReadmeUnavailableReason,
} from './sub-components/brick-readme-unavailable/BrickReadmeUnavailable';
import { BrickUsedByAppsNotice } from './sub-components/brick-used-by-apps-notice/BrickUsedByAppsNotice';
import { BrickVersionBanner } from './sub-components/brick-version-banner/BrickVersionBanner';
import { BrickWarningNotice } from './sub-components/brick-warning-notice/BrickWarningNotice';
import { DisabledTabLabel } from './sub-components/disabled-tab-label/DisabledTabLabel';
import { AiModelsTab } from './sub-components/tabs/ai-models-tab/AiModelsTab';
import { AiModelsTableTab } from './sub-components/tabs/ai-models-tab/AiModelsTableTab';
import { DocumentationTab } from './sub-components/tabs/DocumentationTab';
import { ExamplesTab } from './sub-components/tabs/examples-tab/ExamplesTab';
import { OverviewTab } from './sub-components/tabs/OverviewTab';
import { getInstalledSizeBytes } from './sub-components/tabs/versions-tab/versionFormat';
import { VersionPicker } from './sub-components/tabs/versions-tab/VersionPicker';
import { VersionsTable } from './sub-components/tabs/versions-tab/VersionsTable';

type BrickDetailTab = {
  id: BrickDetailTabId;
  label: MessageDescriptor;
  hasContent?: boolean;
  render: () => React.ReactNode;
};

const DEFAULT_TAB: BrickDetailTabId = 'overview';

// Only an explicit "not installed" status warns: a missing or transitional
// status (an install in progress) must not tell the user to install the Brick.
// The CLI sends only "installed" today; the spelling follows ModelStatus.
const isNotInstalled = (status?: string): boolean =>
  status === BRICK_NOT_INSTALLED;

const getReadmeUnavailableReason = ({
  hasReadme,
  isDeprecated,
  isOffline,
  isReadmeOffline,
  isReadmeError,
}: {
  hasReadme: boolean;
  isDeprecated: boolean;
  isOffline: boolean;
  isReadmeOffline: boolean;
  isReadmeError: boolean;
}): BrickReadmeUnavailableReason | undefined => {
  switch (true) {
    // A Deprecated Brick is still on the board, which usually has its README.
    case isDeprecated && !hasReadme:
      return 'removed';
    case isOffline:
      return 'offline';
    case isReadmeOffline && !hasReadme:
      return 'computerOffline';
    case isReadmeError && !hasReadme:
      return 'apiError';
    default:
      return undefined;
  }
};

interface BrickDetailProps {
  brickId: string;
  brickDetailLogic: BrickDetailLogic;
  selectedTab?: BrickDetailTabId;
  onSelectedTabChange?: (tab: BrickDetailTabId) => void;
  showInstallStatus?: boolean;
  boardName?: string;
  // The Bricks page. The editor passes both through EditorAppContext.
  isBoardOffline?: boolean;
  onTryAgain?: () => void;
  aiModelsView?: 'cards' | 'table';
  aiModelsTableModelColumnMinWidth?: number;
}

const BrickDetail: React.FC<BrickDetailProps> = ({
  brickId,
  brickDetailLogic,
  selectedTab: controlledSelectedTab,
  onSelectedTabChange,
  showInstallStatus = false,
  boardName,
  isBoardOffline = false,
  onTryAgain,
  aiModelsView = 'cards',
  aiModelsTableModelColumnMinWidth,
}: BrickDetailProps) => {
  const { formatMessage } = useI18n();
  const isTabControlled = controlledSelectedTab !== undefined;
  const [internalSelectedTab, setInternalSelectedTab] =
    useState<BrickDetailTabId>(DEFAULT_TAB);
  const selectedTab = controlledSelectedTab ?? internalSelectedTab;
  const handleSelectedTabChange = (tab: BrickDetailTabId): void => {
    // Track the tab internally only while uncontrolled: writing it when the
    // parent owns the selection leaves a second source of truth.
    if (!isTabControlled) {
      setInternalSelectedTab(tab);
    }
    onSelectedTabChange?.(tab);
  };
  const logic = brickDetailLogic(brickId);
  const { versions } = logic;
  const editorApp = useEditorAppContext();
  const brickAppState = editorApp?.getBrickState(brickId);
  const boardOffline = editorApp ? !!editorApp.isBoardOffline : isBoardOffline;
  const retryBrickDetail = editorApp ? editorApp.retryBrickDetail : onTryAgain;
  // Only a Brick that is not on the board needs the internet: an installed
  // Brick, built-in ones included, reads its README from the board.
  // brickAppState is undefined for an App's custom Brick.
  const isOffline =
    boardOffline &&
    (showInstallStatus || !!brickAppState) &&
    isNotInstalled(logic.brick?.status);
  const isDeprecated = !!logic.brick?.orphan;
  const readmeUnavailable = getReadmeUnavailableReason({
    hasReadme: !!logic.readme?.trim(),
    isDeprecated,
    isOffline,
    isReadmeOffline: !!logic.isReadmeOffline,
    isReadmeError: !!logic.isReadmeError,
  });
  // A failed README download is shown as the offline case: every tab but
  // Overview is disabled, with no tooltip.
  const isTabsLikeOffline = isOffline || readmeUnavailable === 'apiError';
  const appControls =
    editorApp && brickAppState
      ? {
          ...brickAppState,
          appName: editorApp.appName,
          isReadOnly: editorApp.isReadOnly,
          isAddDisabled: isOffline,
          onAdd: (): void => editorApp.addBrick(brickId),
          onRemove: (): void => editorApp.removeBrick(brickId),
          onReviewVersions: versions?.app
            ? (): void => handleSelectedTabChange('versions')
            : undefined,
        }
      : undefined;
  const ModelsTab = aiModelsView === 'table' ? AiModelsTableTab : AiModelsTab;
  const {
    brick,
    isBrickLoading,
    brickInstance,
    isCustomBrick,
    readme,
    apiDocs,
    examples,
    models,
    readOnly,
    trainNewModelEnabled,
    addHuggingFaceModelEnabled,
    isReadOnlyApp,
    isLockedApp,
    configureDialogProps,
    trainNewModelDialogProps,
    onTrainNewModelClick,
    openExternalLink,
    updateModelInUse,
    addHuggingFaceModelDialogProps,
    version: catalogueVersion,
  } = logic;

  // A Brick that is not on the board disables the tabs that read the Brick on
  // the board. Versions reads the versions API instead.
  const isBrickNotInstalled =
    (showInstallStatus || !!brickAppState) && isNotInstalled(brick?.status);

  const onModelSelect = readOnly ? undefined : updateModelInUse;

  const renderOverview = (): React.ReactNode => {
    if (readmeUnavailable) {
      return (
        <BrickReadmeUnavailable
          reason={readmeUnavailable}
          onTryAgain={retryBrickDetail}
        />
      );
    }
    if (logic.isReadmeLoading) {
      return (
        <div className={styles['loader']}>
          <ArduinoLoader />
        </div>
      );
    }
    return (
      <OverviewTab
        readme={readme}
        usages={brick?.used_by_apps ?? []}
        onOpenExternalLink={openExternalLink}
      />
    );
  };

  const tabs: BrickDetailTab[] = [
    {
      id: 'overview',
      label: messages.overviewTab,
      render: renderOverview,
    },
    {
      id: 'examples',
      label: messages.examplesTab,
      hasContent: (brick?.code_examples ?? []).length !== 0,
      render: () => (
        <ExamplesTab
          examples={examples}
          onOpenExternalLink={openExternalLink}
        />
      ),
    },
    {
      id: 'documentation',
      label: messages.documentationTab,
      hasContent: (brick?.api_docs_path ?? '').trim() !== '',
      render: () => (
        <DocumentationTab
          apiDocs={apiDocs}
          onOpenExternalLink={openExternalLink}
        />
      ),
    },
    {
      id: 'aiModels',
      label: messages.aiModelsTab,
      hasContent: (brick?.compatible_models ?? []).length !== 0,
      render: () => (
        <ModelsTab
          models={models ?? []}
          modelActions={logic}
          inUseModelId={brickInstance?.model}
          onModelSelect={onModelSelect}
          readOnly={readOnly}
          isReadOnlyApp={isReadOnlyApp}
          isLockedApp={isLockedApp}
          trainNewModelEnabled={trainNewModelEnabled}
          addHuggingFaceModelEnabled={addHuggingFaceModelEnabled}
          addHuggingFaceModelDialogProps={addHuggingFaceModelDialogProps}
          trainNewModelDialogProps={trainNewModelDialogProps}
          onTrainNewModelClick={onTrainNewModelClick}
          modelColumnMinWidth={aiModelsTableModelColumnMinWidth}
        />
      ),
    },
    {
      id: 'versions',
      label: messages.versionsTab,
      hasContent: !!versions?.hasReleases,
      render: (): React.ReactNode => {
        if (!versions) {
          return null;
        }
        const brickName = brick?.name || brickId;
        const isBrickUsedByApps = (brick?.used_by_apps ?? []).length > 0;
        return versions.app ? (
          <VersionPicker
            brickName={brickName}
            versions={versions}
            app={versions.app}
            canInstall={!isDeprecated}
            isInstallDisabled={boardOffline}
            isDeprecated={isDeprecated}
          />
        ) : (
          <VersionsTable
            brickName={brickName}
            versions={versions}
            isBrickUsedByApps={isBrickUsedByApps}
            canInstall={!isDeprecated}
            isInstallDisabled={boardOffline}
            isDeprecated={isDeprecated}
          />
        );
      },
    },
  ];

  const visibleTabs = tabs.filter((tab) => tab.hasContent ?? true);
  // Versions stays enabled for a Brick not on the board: it installs a
  // specific version, or picks the App's version when the App has the Brick.
  // Offline: every tab but Overview, which shows the empty state.
  let disabledKeys: BrickDetailTabId[] = [];
  if (isTabsLikeOffline) {
    disabledKeys = visibleTabs
      .filter(({ id }) => id !== DEFAULT_TAB)
      .map(({ id }) => id);
  } else if (isBrickNotInstalled) {
    disabledKeys = visibleTabs
      .filter(({ id }) => id !== DEFAULT_TAB && id !== 'versions')
      .map(({ id }) => id);
  }
  // A tab asked for by id (a search result, the AI models shortcut) may have no content for this brick.
  const shownTab =
    disabledKeys.includes(selectedTab) ||
    !visibleTabs.some(({ id }) => id === selectedTab)
      ? DEFAULT_TAB
      : selectedTab;

  const latestRow = versions?.rows.find((row) => row.isLatest);
  const appVersion = versions?.app?.usedVersion;
  const appVersionRow = versions?.rows.find(
    (row) => row.version === appVersion,
  );
  // A deprecated Brick has every version removed; its own notice covers that.
  const isAppVersionRemoved = !!appVersionRow?.isOrphan && !isDeprecated;
  const isAppVersionMissing =
    !!appVersionRow && (!appVersionRow.isInstalled || isAppVersionRemoved);
  const appVersionBannerReason = isAppVersionRemoved
    ? 'removed'
    : 'not-installed';
  const installedSize = versions
    ? getInstalledSizeBytes(versions.rows)
    : undefined;
  const boardLabel = versions?.boardName ?? boardName;
  const handleInstall =
    versions && latestRow
      ? (): void => {
          versions.install(latestRow.version).catch(() => undefined);
        }
      : undefined;
  const isInstalling =
    !!latestRow && !!versions?.pendingVersions.includes(latestRow.version);
  const uninstallSize =
    installedSize !== undefined && installedSize > 0
      ? formatBytes(installedSize)
      : undefined;
  // Offline tabs get no tooltip: there is no text for that state.
  const disabledTabTooltip = isTabsLikeOffline
    ? undefined
    : formatMessage(messages.tabNeedsInstall);

  if (isBrickLoading) {
    return (
      <div className={styles['container']}>
        <div className={styles['loader']}>
          <ArduinoLoader />
        </div>
      </div>
    );
  }

  return (
    <div className={styles['container']}>
      {configureDialogProps && brick && (
        <ConfigureAppBrickDialog
          brickId={brick.id}
          isCustomBrick={isCustomBrick}
          {...configureDialogProps}
        />
      )}

      <BrickHeader
        brick={brick}
        version={latestRow?.version ?? catalogueVersion}
        showInstallStatus={showInstallStatus}
        boardName={boardLabel}
        onUninstall={versions?.uninstallBrick}
        uninstallSize={uninstallSize}
        onInstall={handleInstall}
        isInstalling={isInstalling}
        isInstallDisabled={isOffline}
        appControls={appControls}
        onOpenLink={openExternalLink}
        isDeprecated={isDeprecated}
        onConfigure={
          configureDialogProps &&
          ((): void => configureDialogProps.setOpen(true))
        }
      />
      {isDeprecated && (
        <BrickWarningNotice
          text={formatMessage(messages.removedFromGitHubNotice)}
        />
      )}
      {showInstallStatus && isBrickNotInstalled && (
        <BrickUsedByAppsNotice apps={brick?.used_by_apps ?? []} />
      )}
      {versions?.app && appVersionRow && isAppVersionMissing && (
        <BrickVersionBanner
          reason={appVersionBannerReason}
          version={appVersionRow.version}
          appName={versions.app.appName}
          boardName={boardLabel}
          isInstalling={versions.pendingVersions.includes(
            appVersionRow.version,
          )}
          isInstallDisabled={boardOffline}
          onInstall={(): void => {
            versions.install(appVersionRow.version).catch(() => undefined);
          }}
          onUseOtherVersions={(): void => handleSelectedTabChange('versions')}
        />
      )}
      <Tabs
        selectedKey={shownTab}
        disabledKeys={disabledKeys}
        onSelectionChange={(key: Key): void => {
          const tab = tabs.find(({ id }) => id === key);
          if (tab) {
            handleSelectedTabChange(tab.id);
          }
        }}
        keyboardActivation="manual"
        classes={{
          tabs: styles['tabs'],
          tabList: styles['tab-list'],
          tab: styles['tab'],
          tabText: styles['tab-text'],
          tabSelected: styles['tab-selected'],
          tabPanel: styles['tab-panel'],
        }}
      >
        {visibleTabs.map((tab) => {
          const label = formatMessage(tab.label);
          const isDisabled = disabledKeys.includes(tab.id);
          const tabTitle = isDisabled ? (
            <DisabledTabLabel label={label} tooltip={disabledTabTooltip} />
          ) : (
            label
          );
          return (
            <Item key={tab.id} textValue={label} title={tabTitle}>
              <div className={styles['tab-item-container']}>{tab.render()}</div>
            </Item>
          );
        })}
      </Tabs>
    </div>
  );
};

export default BrickDetail;
