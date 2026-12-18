import {
  Console,
  ConsoleClipboard,
  useConsoleView,
} from '@cloud-editor-mono/ide-toolkit/lib/console';
import { EditorComponentsProvider } from '@cloud-editor-mono/ide-toolkit/lib/editor-components';
import clsx from 'clsx';

import { SerialMonitorSendRow } from '../../../../serial-monitor';
import { appLabEditorComponents } from '../../editor-panel/appLabEditorComponents';
import { codeMirrorParams } from '../config';
import styles from '../multiple-console-panel.module.scss';
import { ConsoleSource, ConsoleTabLogic } from '../multipleConsolePanel.type';

interface ConsoleTabProps {
  source: ConsoleSource;
  consoleTabLogic: ConsoleTabLogic;
  isActive: boolean;
  hasSendRow: boolean;
  placeholder: string;
  clipboard: ConsoleClipboard;
  useWebWorker: boolean;
  autoScrollEnabled: boolean;
  onAutoScrollChanged: (enabled: boolean) => void;
  timestampsActive: boolean;
  onTimestampsChanged: (enabled: boolean) => void;
}

const ConsoleTab: React.FC<ConsoleTabProps> = ({
  source,
  consoleTabLogic,
  isActive,
  hasSendRow,
  placeholder,
  clipboard,
  useWebWorker,
  autoScrollEnabled,
  onAutoScrollChanged,
  timestampsActive,
  onTimestampsChanged,
}: ConsoleTabProps) => {
  const view = useConsoleView({
    codeMirrorParams,
    searchEnabled: false,
    useWebWorker,
    autoScrollEnabled,
    onAutoScrollChanged,
    timestampsActive,
    onTimestampsChanged,
  });

  const { contentUpdateLogic, onMessageSend } = consoleTabLogic(source);
  contentUpdateLogic(view.appendContent, view.resetContent);

  return (
    <div
      className={clsx(styles['serial-monitor-wrapper'], {
        [styles['hidden']]: !isActive,
      })}
    >
      <EditorComponentsProvider components={appLabEditorComponents}>
        <Console
          view={view}
          clipboard={clipboard}
          classes={{
            content: clsx(
              styles['serial-monitor-contents-content'],
              source.style
                ? styles[`serial-monitor-contents-content--${source.style}`]
                : null,
            ),
            wrapper: clsx(styles['serial-monitor-contents-wrapper'], {
              [styles['has-actions']]: hasSendRow,
            }),
            trigger: styles['serial-monitor-contents-trigger'],
            viewNewDataButton: styles['serial-monitor-scroll-down-app-lab'],
          }}
        />
      </EditorComponentsProvider>
      {hasSendRow && (
        <SerialMonitorSendRow
          onMessageSend={onMessageSend}
          scrollToBottom={view.scrollToBottom}
          disabled={false}
          placeholder={placeholder}
          classes={{
            wrapper: styles['serial-monitor-actions-wrapper'],
            selector: {
              wrapper: styles['serial-monitor-actions-selector'],
              menu: styles['serial-monitor-actions-selector-menu'],
              menuPopover:
                styles['serial-monitor-actions-selector-menu-popover'],
            },
            input: {
              input: styles['serial-monitor-actions-input'],
              button: styles['serial-monitor-actions-input-button'],
            },
          }}
        />
      )}
    </div>
  );
};

export default ConsoleTab;
