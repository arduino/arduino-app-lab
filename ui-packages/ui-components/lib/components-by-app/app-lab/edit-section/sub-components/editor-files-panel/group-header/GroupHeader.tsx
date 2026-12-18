import { CaretDown } from '@cloud-editor-mono/images/assets/icons';
import clsx from 'clsx';
import { ReactElement, ReactNode } from 'react';

import { XXSmall } from '../../../../../../typography';
import styles from '../../../app-lab-edit-section.module.scss';

interface GroupHeaderProps {
  label: string;
  isCollapsed: boolean;
  onToggle: () => void;
  children: ReactNode;
}

export function GroupHeader({
  label,
  isCollapsed,
  onToggle,
  children,
}: GroupHeaderProps): ReactElement {
  return (
    <div className={styles['group-header']} role="group" aria-label={label}>
      <button
        type="button"
        aria-expanded={!isCollapsed}
        onClick={onToggle}
        className={clsx(
          styles['header-button'],
          isCollapsed && styles['collapsed'],
        )}
      >
        <CaretDown
          className={styles['header-button-icon']}
          aria-hidden="true"
        />
        <XXSmall semibold className={styles['header-button-label']}>
          {label}
        </XXSmall>
      </button>
      {children}
    </div>
  );
}
