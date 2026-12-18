import { ReactElement, useId, useLayoutEffect, useRef, useState } from 'react';

import { useI18n } from '../../../i18n/useI18n';
import { Button, ButtonSize, ButtonVariant } from '../essential/button';
import { messages } from './messages';
import styles from './popover-panel.module.scss';

interface PopoverPanelDescriptionProps {
  label?: string;
  children: string;
}

export function PopoverPanelDescription({
  label,
  children,
}: PopoverPanelDescriptionProps): ReactElement {
  const { formatMessage } = useI18n();
  const descriptionId = useId();
  const descriptionRef = useRef<HTMLParagraphElement>(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isTruncated, setIsTruncated] = useState(false);

  useLayoutEffect(() => {
    const description = descriptionRef.current;
    const canMeasure = description && !isExpanded;
    if (!canMeasure) return;

    const measure = (): void => {
      setIsTruncated(description.scrollHeight > description.clientHeight);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(description);
    return () => observer.disconnect();
  }, [children, isExpanded]);

  return (
    <div className={styles['section']}>
      {label && <div className={styles['section-label']}>{label}</div>}
      <p
        id={descriptionId}
        ref={descriptionRef}
        className={styles['description']}
        data-expanded={isExpanded || undefined}
      >
        {children}
      </p>
      {isTruncated && (
        <Button
          size={ButtonSize.Small}
          variant={ButtonVariant.Tertiary}
          classes={{
            button: styles['section-toggle'],
            textButtonText: styles['section-toggle-text'],
          }}
          aria-controls={descriptionId}
          aria-expanded={isExpanded}
          onClick={(): void => setIsExpanded((current) => !current)}
        >
          {formatMessage(isExpanded ? messages.showLess : messages.showMore)}
        </Button>
      )}
    </div>
  );
}
