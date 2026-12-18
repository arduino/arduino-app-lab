import {
  Console,
  useConsoleView,
} from '@cloud-editor-mono/ide-toolkit/lib/console';
import clsx from 'clsx';
import { useCallback, useRef } from 'react';

import styles from './serial-monitor.module.scss';
import {
  SerialMonitorProps,
  SerialMonitorStatus,
  ShowTooltipHandle,
} from './SerialMonitor.type';
import SerialMonitorActions from './sub-components/SerialMonitorActions';
import SerialMonitorStatusOverlay from './sub-components/SerialMonitorStatusOverlay';
import SerialMonitorToolbar from './sub-components/SerialMonitorToolbar';

const DEFAULT_SERIAL_MONITOR_CODE_MIRROR_PARAMS = {
  lineSeparator: '\n',
  wrapLines: false,
};

const SerialMonitor = <T = unknown,>(
  props: SerialMonitorProps<T>,
): React.ReactElement => {
  const {
    serialMonitorLogic,
    clipboard,
    useWebWorker,
    resetSource,
    logSource,
    classes,
    hasToolbar = true,
    hasActions = true,
    //Default values for the Serial Monitor on the cloud editor
    codeMirrorParams = DEFAULT_SERIAL_MONITOR_CODE_MIRROR_PARAMS,
    sendMessagePlaceholder,
    autoScrollEnabled,
    onAutoScrollChanged,
    timestampsActive: controlledTimestampsActive,
    onTimestampsChanged,
  } = props;

  const {
    deviceName,
    portName,
    contentUpdateLogic,
    baudRates,
    selectedBaudRate,
    onBaudRateSelected,
    onPlayPause,
    onMessageSend,
    clearMessages,
    status,
    disabled,
  } = serialMonitorLogic(logSource);

  const searchBtnRef = useRef<ShowTooltipHandle>(null);
  const showSearchDisabledTooltip = useCallback(() => {
    searchBtnRef.current?.showTooltip(true);
    setTimeout(() => {
      searchBtnRef.current?.showTooltip(false);
    }, 3000);
  }, []);

  const view = useConsoleView({
    codeMirrorParams,
    searchEnabled: status !== SerialMonitorStatus.Active,
    onSearchBlocked: showSearchDisabledTooltip,
    useWebWorker,
    exportFileName: 'serial_monitor_export.csv',
    autoScrollEnabled,
    onAutoScrollChanged,
    timestampsActive: controlledTimestampsActive,
    onTimestampsChanged,
  });

  contentUpdateLogic(view.appendContent, view.resetContent, resetSource);

  return (
    <div className={clsx(styles['serial-monitor-wrapper'], classes?.wrapper)}>
      {hasToolbar && (
        <SerialMonitorToolbar
          searchBtnRef={searchBtnRef}
          deviceName={deviceName}
          portName={portName}
          onPlayPause={onPlayPause}
          clearLog={clearMessages}
          onToggleTimestamps={view.toggleTimestamps}
          onToggleSearchPanel={view.toggleSearchPanel}
          timestampsActive={view.timestampsActive}
          onFileExport={view.exportFile}
          status={status}
          disabled={disabled}
        />
      )}
      <Console
        view={view}
        classes={classes?.contents}
        overlay={<SerialMonitorStatusOverlay status={status} />}
        clipboard={clipboard}
      />
      {hasActions && (
        <SerialMonitorActions
          classes={classes?.actions}
          placeholder={sendMessagePlaceholder}
          baudRates={baudRates}
          selectedBaudRate={selectedBaudRate}
          onBaudRateSelected={onBaudRateSelected}
          onMessageSend={onMessageSend}
          status={status}
          disabled={disabled}
          scrollToBottom={view.scrollToBottom}
        />
      )}
    </div>
  );
};

export default SerialMonitor;
