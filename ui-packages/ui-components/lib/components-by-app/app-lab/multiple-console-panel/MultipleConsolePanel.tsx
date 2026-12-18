import {
  ChevronUp,
  Clear,
  CloseX,
  NavigationArrow,
  NavigationChevron,
  StopWatch,
  StopWatchDisable,
  Terminal,
} from '@cloud-editor-mono/images/assets/icons';
import {
  Button,
  ButtonAppearance,
  ButtonSize,
  ButtonVariant,
  CONSOLE_SOURCE_KEYS,
  ConsolePanelProps,
  IconButton,
  ProgressBar,
  Tabs,
  useI18n,
} from '@cloud-editor-mono/ui-components/lib/components-by-app/app-lab';
import clsx from 'clsx';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { useSendMessage } from './hooks/useSendMessage';
import { messages } from './messages';
import styles from './multiple-console-panel.module.scss';
import ConsoleTab from './sub-components/ConsoleTab';
import { getOrderedConsoleTabs } from './utils';

const MultipleConsolePanel: React.FC<ConsolePanelProps> = (
  props: ConsolePanelProps,
) => {
  const { formatMessage } = useI18n();
  const {
    multipleConsolePanelLogic,
    isCollapsed = true,
    isCollapsedKnown = true,
    toggleCollapse,
    isMaximized,
    onMaximize,
    onMinimize,
  } = props;

  const {
    //showLogs,
    consoleTabs,
    consoleSources,
    activeTab,
    setActiveTab,
    selectedBoard,
    consoleTabLogic,
    clipboard,
    useWebWorker,
    isAppStarting,
    isAppStopping,
    isAppReloading = false,
  } = multipleConsolePanelLogic();

  const [autoscrollStates, setAutoscrollStates] = useState<
    Record<string, boolean>
  >({});
  const [timestampStates, setTimestampStates] = useState<
    Record<string, boolean>
  >({});

  const isAppBusy = isAppStarting || isAppStopping || isAppReloading;
  const wasAppBusyRef = useRef(false);

  // Open only when the App becomes busy, so the user can still close the
  // console while it starts or stops. Wait for the real collapsed state, or a
  // busy mount reads the placeholder `false` and never opens.
  useEffect(() => {
    if (!isCollapsedKnown) {
      return;
    }
    if (isAppBusy && !wasAppBusyRef.current && isCollapsed) {
      toggleCollapse?.();
    }
    wasAppBusyRef.current = isAppBusy;
  }, [isAppBusy, isCollapsed, isCollapsedKnown, toggleCollapse]);

  const placeholder = useSendMessage(selectedBoard);

  const orderedConsoleTabs = useMemo(
    () => getOrderedConsoleTabs(consoleTabs),
    [consoleTabs],
  );

  const disabledControls = orderedConsoleTabs.length === 0;

  const handleToggleAutoscroll = useCallback((): void => {
    if (activeTab) {
      setAutoscrollStates((prev) => ({
        ...prev,
        [activeTab]: !(prev[activeTab] ?? true),
      }));
    }
  }, [activeTab]);

  const handleAutoScrollChanged = useCallback(
    (tab: string, enabled: boolean): void => {
      setAutoscrollStates((prev) => ({
        ...prev,
        [tab]: enabled,
      }));
    },
    [],
  );

  const handleToggleTimestamps = useCallback((): void => {
    if (activeTab) {
      setTimestampStates((prev) => ({
        ...prev,
        [activeTab]: !(prev[activeTab] ?? false),
      }));
    }
  }, [activeTab]);

  const handleTimestampsChanged = useCallback(
    (tab: string, enabled: boolean): void => {
      setTimestampStates((prev) => ({
        ...prev,
        [tab]: enabled,
      }));
    },
    [],
  );

  const autoscrollActive = (activeTab && autoscrollStates[activeTab]) ?? true;

  const timestampsActive = (activeTab && timestampStates[activeTab]) ?? false;

  return (
    <>
      {isCollapsed ? (
        <div className={styles['empty-console']}>
          <div className={styles['empty-console--left']}>
            <Button
              size={ButtonSize.XXSmall}
              variant={ButtonVariant.Tertiary}
              appearance={ButtonAppearance.LowContrast}
              Icon={NavigationArrow}
              onClick={(): void => toggleCollapse?.()}
            >
              {formatMessage(messages.openConsole)}
            </Button>
          </div>
          <div className={styles['empty-console--right']}>
            <IconButton
              size={ButtonSize.XXSmall}
              variant={ButtonVariant.Tertiary}
              appearance={ButtonAppearance.LowContrast}
              label={formatMessage(messages.openConsole)}
              Icon={ChevronUp}
              onClick={(): void => toggleCollapse?.()}
            />
          </div>
        </div>
      ) : null}
      <div
        className={clsx(styles['console-panel'], {
          [styles['hidden']]: isCollapsed,
        })}
      >
        <div className={styles['console-panel-header']}>
          <Tabs
            tabs={orderedConsoleTabs}
            activeTab={activeTab}
            onTabChange={setActiveTab}
            size="small"
            tabDictionary={(tab): string => {
              switch (tab) {
                case CONSOLE_SOURCE_KEYS.STARTUP:
                  return formatMessage(messages.tabAppLaunch);
                case CONSOLE_SOURCE_KEYS.PYTHON:
                  return formatMessage(messages.tabPython);
                case CONSOLE_SOURCE_KEYS.SERIAL_MONITOR:
                  return formatMessage(messages.tabSerialMonitor);
                default:
                  return formatMessage(messages.tabUnknown, { tab });
              }
            }}
          />
          <div className={styles['console-panel-header--actions']}>
            <IconButton
              size={ButtonSize.XXSmall}
              variant={ButtonVariant.Tertiary}
              appearance={ButtonAppearance.LowContrast}
              label={formatMessage(
                autoscrollActive
                  ? messages.disableAutoscroll
                  : messages.enableAutoscroll,
              )}
              Icon={NavigationChevron}
              disabled={disabledControls}
              onClick={handleToggleAutoscroll}
            />
            <IconButton
              size={ButtonSize.XXSmall}
              variant={ButtonVariant.Tertiary}
              appearance={ButtonAppearance.LowContrast}
              onClick={handleToggleTimestamps}
              label={formatMessage(
                timestampsActive
                  ? messages.hideTimestamp
                  : messages.showTimestamp,
              )}
              Icon={timestampsActive ? StopWatchDisable : StopWatch}
              disabled={disabledControls}
            />
            <IconButton
              size={ButtonSize.XXSmall}
              variant={ButtonVariant.Tertiary}
              appearance={ButtonAppearance.LowContrast}
              onClick={(): void => {
                if (activeTab && consoleSources[activeTab]?.resetSubject) {
                  consoleSources[activeTab].resetSubject?.next();
                }
              }}
              label={formatMessage(messages.clearLog)}
              Icon={Clear}
              disabled={disabledControls}
            />
            <IconButton
              size={ButtonSize.XXSmall}
              variant={ButtonVariant.Tertiary}
              appearance={ButtonAppearance.LowContrast}
              label={formatMessage(
                isMaximized ? messages.minimize : messages.maximize,
              )}
              classes={{
                icon: clsx({
                  [styles['console-panel-header--actions-maximized']]:
                    isMaximized,
                }),
              }}
              Icon={ChevronUp}
              onClick={isMaximized ? onMinimize : onMaximize}
            />
            <IconButton
              size={ButtonSize.XXSmall}
              variant={ButtonVariant.Tertiary}
              appearance={ButtonAppearance.LowContrast}
              label={formatMessage(messages.close)}
              Icon={CloseX}
              onClick={(): void => toggleCollapse?.()}
            />
          </div>
        </div>
        <div className={styles['console-panel-monitor']}>
          <ProgressBar
            classes={{ progressBar: styles['progress-bar'] }}
            active={isAppBusy}
          />
          {orderedConsoleTabs.length === 0 ? (
            <div className={styles['console-panel-monitor--empty']}>
              <div>
                <Terminal />
              </div>
              <span>{formatMessage(messages.runAppToGenerate)}</span>
            </div>
          ) : (
            orderedConsoleTabs.map((tab) => (
              <ConsoleTab
                key={`monitor-${tab}-${consoleSources[tab].id}`}
                source={consoleSources[tab]}
                consoleTabLogic={consoleTabLogic}
                isActive={activeTab === tab}
                hasSendRow={tab === CONSOLE_SOURCE_KEYS.SERIAL_MONITOR}
                placeholder={placeholder}
                clipboard={clipboard}
                useWebWorker={useWebWorker}
                autoScrollEnabled={autoscrollStates[tab] ?? true}
                onAutoScrollChanged={(enabled): void =>
                  handleAutoScrollChanged(tab, enabled)
                }
                timestampsActive={timestampStates[tab] ?? false}
                onTimestampsChanged={(enabled): void =>
                  handleTimestampsChanged(tab, enabled)
                }
              />
            ))
          )}
        </div>
      </div>
    </>
  );
};

export default MultipleConsolePanel;
