import { useTooltip } from '../../../essential/tooltip';
import styles from './disabled-tab-label.module.scss';

interface DisabledTabLabelProps {
  label: string;
  // Says why the tab is disabled. Missing: no tooltip.
  tooltip?: string;
}

export const DisabledTabLabel: React.FC<DisabledTabLabelProps> = ({
  label,
  tooltip,
}: DisabledTabLabelProps) => {
  const { props, renderTooltip } = useTooltip({ content: tooltip ?? '' });

  if (!tooltip) {
    return <span className={styles['label']}>{label}</span>;
  }

  return (
    <span {...props} className={styles['label']}>
      {label}
      {renderTooltip()}
    </span>
  );
};
