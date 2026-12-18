import { Warning } from '@cloud-editor-mono/images/assets/icons';

import { useTooltip } from '../../../../essential/tooltip';
import styles from './versions-tab.module.scss';

export const VersionWarning: React.FC<{ text: string }> = ({
  text,
}: {
  text: string;
}) => {
  const { props, renderTooltip } = useTooltip({ content: text });
  return (
    <span {...props} className={styles['tooltip-anchor']}>
      <Warning
        role="img"
        aria-label={text}
        className={styles['warning-icon']}
      />
      {renderTooltip()}
    </span>
  );
};
