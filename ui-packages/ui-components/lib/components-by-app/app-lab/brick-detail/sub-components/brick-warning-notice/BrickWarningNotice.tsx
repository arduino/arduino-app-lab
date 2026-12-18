import { Warning } from '@cloud-editor-mono/images/assets/icons';

import { XXSmall } from '../../../../../typography';
import styles from './brick-warning-notice.module.scss';

interface BrickWarningNoticeProps {
  text: string;
}

export const BrickWarningNotice: React.FC<BrickWarningNoticeProps> = ({
  text,
}: BrickWarningNoticeProps) => (
  <div role="status" className={styles['notice']}>
    <Warning aria-hidden="true" className={styles['icon']} />
    <XXSmall className={styles['text']}>{text}</XXSmall>
  </div>
);
