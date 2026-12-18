import clsx from 'clsx';

import useSelectLineEnding from '../hooks/useSelectLineEnding';
import { SerialMonitorSendRowProps } from '../SerialMonitor.type';
import LineEndingSelector from './LineEndingSelector';
import Send from './Send';
import styles from './serial-monitor-actions.module.scss';

// The line ending and the input of SerialMonitorActions, for a host with no baud rate to choose.
const SerialMonitorSendRow: React.FC<SerialMonitorSendRowProps> = ({
  onMessageSend,
  scrollToBottom,
  disabled,
  placeholder,
  classes,
}: SerialMonitorSendRowProps) => {
  const { lineEndings, selectedLineEnding, onLineEndingSelected } =
    useSelectLineEnding();

  return (
    <div className={clsx(styles['serial-monitor-actions'], classes?.wrapper)}>
      <LineEndingSelector
        lineEndings={lineEndings}
        onLineEndingSelected={onLineEndingSelected}
        disabled={disabled}
        selectedLineEnding={selectedLineEnding}
        classes={{
          ...classes?.selector,
          menuPopover: clsx(
            styles['menu-popover'],
            classes?.selector?.menuPopover,
          ),
        }}
      />
      <Send
        onSend={onMessageSend}
        scrollToBottom={scrollToBottom}
        disabled={disabled}
        selectedLineEnding={selectedLineEnding}
        classes={classes?.input}
        placeholder={placeholder}
      />
    </div>
  );
};

export default SerialMonitorSendRow;
