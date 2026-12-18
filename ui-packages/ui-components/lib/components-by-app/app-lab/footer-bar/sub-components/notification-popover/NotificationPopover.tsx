import {
  Notification,
  useI18n,
  XXSmall,
} from '@cloud-editor-mono/ui-components/lib/components-by-app/app-lab';
import clsx from 'clsx';
import { useId } from 'react';

import { Popover } from '../../../essential/popover';
import { messages } from '../../messages';
import popoverStyles from '../footer-popover/footer-popover.module.scss';
import styles from './notification-popover.module.scss';

interface NotificationPopoverProps {
  items: Notification[];
}
const NotificationPopover: React.FC<NotificationPopoverProps> = ({
  items,
}: NotificationPopoverProps) => {
  const { formatMessage } = useI18n();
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
          <XXSmall>{formatMessage(messages.notificationPanelTitle)}</XXSmall>
        </div>
      </div>
      <div
        className={clsx(
          popoverStyles['content'],
          styles['notification-menu-content'],
        )}
      >
        {items.length > 0 ? (
          items.map((item, index) => (
            <div
              role={item.onClick ? 'button' : undefined}
              title={item.tooltip}
              key={index}
              className={clsx(styles['notification-item'], {
                [styles['is-clickable']]: !!item.onClick,
              })}
              onClick={item.onClick}
              onKeyUp={item.onClick}
            >
              {item.icon && (
                <span
                  title={item.tooltip}
                  className={styles['notification-icon']}
                >
                  {item.icon}
                </span>
              )}
              <XXSmall className={styles['notification-text']}>
                {item.label}
              </XXSmall>
            </div>
          ))
        ) : (
          <XXSmall className={clsx(styles['no-notifications'])}>
            {formatMessage(messages.notificationPanelNoNotifications)}
          </XXSmall>
        )}
      </div>
    </Popover>
  );
};

export default NotificationPopover;
