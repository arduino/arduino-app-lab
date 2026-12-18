import { Wifi } from '@cloud-editor-mono/images/assets/icons';
import {
  Button,
  ButtonVariant,
  useI18n,
  XXSmall,
} from '@cloud-editor-mono/ui-components/lib/components-by-app/app-lab';
import clsx from 'clsx';
import { useContext, useId } from 'react';
import { OverlayTriggerStateContext } from 'react-aria-components';

import { Popover } from '../../../essential/popover';
import { messages } from '../../messages';
import popoverStyles from '../footer-popover/footer-popover.module.scss';
import styles from './network-popover.module.scss';

interface NetworkPopoverProps {
  ssid?: string;
  ipAddress?: string | null;
  isConnected?: boolean;
  onChange?: () => void;
}
const NetworkPopover: React.FC<NetworkPopoverProps> = ({
  ssid,
  ipAddress,
  isConnected,
  onChange,
}: NetworkPopoverProps) => {
  const { formatMessage } = useI18n();
  const state = useContext(OverlayTriggerStateContext);
  const titleId = useId();

  return (
    <Popover
      aria-labelledby={titleId}
      placement="top end"
      offset={4}
      className={popoverStyles['popover']}
    >
      <div className={popoverStyles['header']}>
        <div id={titleId} className={popoverStyles['header-title']}>
          <Wifi />
          <XXSmall>{formatMessage(messages.networkPanelTitle)}</XXSmall>
        </div>
        {onChange && (
          <Button
            variant={ButtonVariant.Secondary}
            onClick={(): void => {
              state?.close();
              onChange();
            }}
            classes={{
              button: styles['network-button'],
              textButtonText: styles['network-button-text'],
            }}
          >
            {formatMessage(messages.networkPanelChangeButton)}
          </Button>
        )}
      </div>
      <div
        className={clsx(
          popoverStyles['content'],
          styles['network-menu-content'],
        )}
      >
        <span className={clsx(styles['network-item'])}>
          {formatMessage(messages.networkPanelSSIDLabel, {
            ssid: ssid ?? '-',
          })}
        </span>
        <span className={clsx(styles['network-item'])}>
          {formatMessage(messages.networkPanelIPLabel, {
            ipAddress: ipAddress ?? '-',
          })}
        </span>
        <span
          className={clsx(styles['network-status'], {
            [styles['connected']]: isConnected,
          })}
        >
          {isConnected
            ? formatMessage(messages.networkPanelConnectedStatus)
            : formatMessage(messages.networkPanelNotConnectedStatus)}
        </span>
      </div>
    </Popover>
  );
};

export default NetworkPopover;
