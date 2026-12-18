import {
  WifiConnected,
  WifiDisconnected,
} from '@cloud-editor-mono/images/assets/icons';
import {
  ButtonAppearance,
  ButtonSize,
  ButtonVariant,
  useI18n,
} from '@cloud-editor-mono/ui-components/lib/components-by-app/app-lab';
import clsx from 'clsx';
import { DialogTrigger, Pressable } from 'react-aria-components';

import { IconButton } from '../../../essential/icon-button';
import { SystemResource } from '../../FooterBar.type';
import { messages } from '../../messages';
import NetworkPopover from '../network-popover/NetworkPopover';
import styles from './network.module.scss';

interface NetworkProps {
  networkItem: SystemResource | undefined;
  boardIP?: string | null;
}

export const Network: React.FC<NetworkProps> = ({
  networkItem,
  boardIP,
}: NetworkProps) => {
  const { formatMessage } = useI18n();

  const isConnected = networkItem?.state === 'default';

  return (
    <DialogTrigger>
      <Pressable>
        <IconButton
          label={networkItem?.label || formatMessage(messages.network)}
          Icon={isConnected ? WifiConnected : WifiDisconnected}
          variant={ButtonVariant.Tertiary}
          appearance={ButtonAppearance.LowContrast}
          size={ButtonSize.XSmall}
          classes={{
            button: clsx(styles['network-button'], {
              [styles['connected']]: isConnected,
            }),
          }}
        />
      </Pressable>
      <NetworkPopover
        ssid={networkItem?.label}
        ipAddress={boardIP}
        isConnected={isConnected}
        onChange={networkItem?.onClick}
      />
    </DialogTrigger>
  );
};
