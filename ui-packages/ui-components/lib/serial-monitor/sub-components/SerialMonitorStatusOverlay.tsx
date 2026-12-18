import { CloseX } from '@cloud-editor-mono/images/assets/icons';
import { useCallback, useEffect, useState } from 'react';
import { usePreviousDistinct } from 'react-use';

import { useI18n } from '../../i18n/useI18n';
import { XSmall, XXSmall } from '../../typography';
import { messages as translations } from '../messages';
import { SerialMonitorStatus } from '../SerialMonitor.type';
import styles from './serial-monitor-status-overlay.module.scss';

interface SerialMonitorStatusOverlayProps {
  status: SerialMonitorStatus;
}

const SerialMonitorStatusOverlay: React.FC<SerialMonitorStatusOverlayProps> = ({
  status,
}: SerialMonitorStatusOverlayProps) => {
  const { formatMessage } = useI18n();
  const [showErrorMessage, setShowErrorMessage] = useState(false);

  useEffect(() => {
    setShowErrorMessage(
      status === SerialMonitorStatus.Unavailable ||
        status === SerialMonitorStatus.ActiveUnreachable ||
        status === SerialMonitorStatus.PausedUnreachable,
    );
  }, [status]);

  const closeUnavailableMessage = useCallback(() => {
    setShowErrorMessage(false);
  }, []);

  const previousStatus = usePreviousDistinct(status); // ! sets a ref during render, could get out of sync if we use concurrent mode features

  const isConnecting =
    status === SerialMonitorStatus.Connecting ||
    (previousStatus === SerialMonitorStatus.Connecting &&
      status === SerialMonitorStatus.Starting);

  return (
    <>
      {isConnecting && (
        <XSmall monospace>{formatMessage(translations.connecting)}</XSmall>
      )}
      {showErrorMessage && (
        <div className={styles['serial-monitor-error']}>
          <XXSmall>
            {formatMessage(
              status === SerialMonitorStatus.Unavailable
                ? translations.unavailable
                : translations.connectionLost,
            )}
          </XXSmall>
          <CloseX onClick={closeUnavailableMessage} />
        </div>
      )}
    </>
  );
};

export default SerialMonitorStatusOverlay;
