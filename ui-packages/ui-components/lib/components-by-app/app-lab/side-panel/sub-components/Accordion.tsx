import { IconNavigationArrowCaretNormalDown } from '@cloud-editor-mono/images/assets/icons';
import clsx from 'clsx';
import { ReactElement, useId, useState } from 'react';

import { XXSmall } from '../../../../typography';
import styles from './accordion.module.scss';

export interface AccordionProps {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}

export const Accordion = ({
  title,
  children,
  defaultOpen = true,
}: AccordionProps): ReactElement => {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const headerId = useId();
  const contentId = useId();

  return (
    <div className={styles['accordion']}>
      <button
        type="button"
        id={headerId}
        className={styles['accordion-header']}
        aria-expanded={isOpen}
        aria-controls={contentId}
        onClick={(): void => setIsOpen((prev) => !prev)}
      >
        <XXSmall semibold className={styles['accordion-label']}>
          {title}
        </XXSmall>
        <IconNavigationArrowCaretNormalDown
          className={clsx(styles['accordion-caret'], {
            [styles['accordion-caret-collapsed']]: !isOpen,
          })}
        />
      </button>
      {isOpen && (
        <div
          id={contentId}
          role="region"
          aria-labelledby={headerId}
          className={styles['accordion-items']}
        >
          {children}
        </div>
      )}
    </div>
  );
};
