import { Stats } from '@cloud-editor-mono/images/assets/icons';
import {
  useI18n,
  useTooltip,
} from '@cloud-editor-mono/ui-components/lib/components-by-app/app-lab';
import { DialogTrigger, Pressable } from 'react-aria-components';

import { SystemResources } from '../../FooterBar.type';
import { messages } from '../../messages';
import SystemPopover from '../system-popover/SystemPopover';
import styles from './system.module.scss';

interface SystemProps {
  systemResources: SystemResources;
}

export const System: React.FC<SystemProps> = ({
  systemResources,
}: SystemProps) => {
  const { formatMessage } = useI18n();

  const { props: tooltipProps, renderTooltip } = useTooltip({
    content: formatMessage(messages.systemStats),
    direction: 'up',
  });

  return (
    <DialogTrigger>
      <Pressable>
        <div role="button" tabIndex={0} className={styles['system-container']}>
          <div className={styles['system-icon-container']} {...tooltipProps}>
            <Stats />
            {renderTooltip()}
          </div>
        </div>
      </Pressable>
      <SystemPopover systemResources={systemResources} />
    </DialogTrigger>
  );
};
