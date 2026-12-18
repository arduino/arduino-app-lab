import { Bell, BellWithDot } from '@cloud-editor-mono/images/assets/icons';
import {
  Button,
  ButtonAppearance,
  ButtonSize,
  ButtonVariant,
  useI18n,
  useTooltip,
} from '@cloud-editor-mono/ui-components/lib/components-by-app/app-lab';
import clsx from 'clsx';
import { DialogTrigger, Pressable } from 'react-aria-components';

import { Notification as NotificationItem } from '../../FooterBar.type';
import { messages } from '../../messages';
import NotificationPopover from '../notification-popover/NotificationPopover';
import styles from './notification.module.scss';

interface NotificationProps {
  notifications: NotificationItem[];
  newNotifications: number;
  resetNewNotifications: () => void;
}

export const Notification: React.FC<NotificationProps> = ({
  notifications,
  newNotifications,
  resetNewNotifications,
}: NotificationProps) => {
  const { formatMessage } = useI18n();

  const { props: tooltipProps, renderTooltip } = useTooltip({
    content: formatMessage(messages.notifications),
  });

  return (
    <DialogTrigger onOpenChange={resetNewNotifications}>
      <div {...tooltipProps}>
        <Pressable>
          <Button
            variant={ButtonVariant.Tertiary}
            appearance={ButtonAppearance.LowContrast}
            size={ButtonSize.XSmall}
            classes={{ button: styles['notification-button'] }}
          >
            <div className={styles['notification-icon-container']}>
              {newNotifications === 0 ? <Bell /> : <BellWithDot />}
              {newNotifications > 0 && (
                <span className={clsx(styles['notification-label'])}>
                  {newNotifications}
                </span>
              )}
            </div>
          </Button>
        </Pressable>
        {renderTooltip()}
      </div>
      <NotificationPopover items={notifications || []} />
    </DialogTrigger>
  );
};
