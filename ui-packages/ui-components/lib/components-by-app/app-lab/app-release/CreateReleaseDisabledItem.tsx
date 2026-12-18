import { useI18n } from '../../../i18n/useI18n';
import { useTooltip } from '../essential/tooltip';
import styles from './app-release.module.scss';
import { appReleaseMessages as messages } from './messages';

interface CreateReleaseDisabledItemProps {
  reason: string;
}

// The label of a disabled "Create release" menu item, with the reason in a tooltip.
export const CreateReleaseDisabledItem: React.FC<
  CreateReleaseDisabledItemProps
> = ({ reason }: CreateReleaseDisabledItemProps) => {
  const { formatMessage } = useI18n();
  const { props: tooltipProps, renderTooltip } = useTooltip({
    content: reason,
    zIndex: 999999,
  });

  return (
    <span {...tooltipProps} className={styles['disabled-item']}>
      {formatMessage(messages.actionCreateRelease)}
      {renderTooltip(styles['disabled-item-tooltip'])}
    </span>
  );
};
