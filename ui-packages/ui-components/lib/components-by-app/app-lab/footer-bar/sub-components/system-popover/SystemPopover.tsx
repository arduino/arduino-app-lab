import {
  HardwareCpu,
  HardwareNpu,
  HardwareRam,
  HardwareStorage,
  Stats,
} from '@cloud-editor-mono/images/assets/icons';
import {
  SystemResources,
  useI18n,
  XXSmall,
} from '@cloud-editor-mono/ui-components/lib/components-by-app/app-lab';
import clsx from 'clsx';
import { useId } from 'react';

import { Popover } from '../../../essential/popover';
import { messages } from '../../messages';
import popoverStyles from '../footer-popover/footer-popover.module.scss';
import styles from './system-popover.module.scss';

interface SystemPopoverProps {
  systemResources: SystemResources;
}
const SystemPopover: React.FC<SystemPopoverProps> = ({
  systemResources,
}: SystemPopoverProps) => {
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
          <Stats />
          <XXSmall>{formatMessage(messages.systemStats)}</XXSmall>
        </div>
      </div>
      <div className={clsx(popoverStyles['content'], styles['system-stats'])}>
        {systemResources.root?.label ? (
          <span
            className={clsx(
              styles['system-stat'],
              styles[systemResources.root?.state || 'default'],
            )}
          >
            <HardwareStorage />
            {systemResources.root?.label}
          </span>
        ) : null}

        {systemResources.user?.label ? (
          <span
            className={clsx(
              styles['system-stat'],
              styles[systemResources.user?.state || 'default'],
            )}
          >
            <HardwareStorage />
            {systemResources.user?.label}
          </span>
        ) : null}

        {systemResources.ram ? (
          <span
            className={clsx(
              styles['system-stat'],
              styles[systemResources.ram?.state || 'default'],
            )}
          >
            <HardwareRam />
            {systemResources.ram?.label}
          </span>
        ) : null}

        {systemResources.npu?.label ? (
          <span
            className={clsx(
              styles['system-stat'],
              styles[systemResources.npu?.state || 'default'],
            )}
          >
            <HardwareNpu />
            {systemResources.npu?.label}
          </span>
        ) : null}

        {systemResources.cpu?.label ? (
          <span
            className={clsx(
              styles['system-stat'],
              styles[systemResources.cpu?.state || 'default'],
            )}
          >
            <HardwareCpu />
            {systemResources.cpu?.label}
          </span>
        ) : null}
      </div>
    </Popover>
  );
};

export default SystemPopover;
