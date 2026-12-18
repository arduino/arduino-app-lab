import { ReactElement, useId, useState } from 'react';

import { useI18n } from '../../../i18n/useI18n';
import { Button, ButtonSize, ButtonVariant } from '../essential/button';
import { messages } from './messages';
import styles from './popover-panel.module.scss';

const COLLAPSED_CHIP_COUNT = 8;

interface PopoverPanelChipsProps {
  label?: string;
  chips: readonly string[];
}

export function PopoverPanelChips({
  label,
  chips,
}: PopoverPanelChipsProps): ReactElement {
  const { formatMessage } = useI18n();
  const listId = useId();
  const [isExpanded, setIsExpanded] = useState(false);
  const hiddenCount = chips.length - COLLAPSED_CHIP_COUNT;
  const canExpand = hiddenCount > 0;
  const visibleChips =
    isExpanded || !canExpand ? chips : chips.slice(0, COLLAPSED_CHIP_COUNT);

  return (
    <div className={styles['section']}>
      {label && <div className={styles['section-label']}>{label}</div>}
      <ul id={listId} className={styles['chips']} aria-label={label}>
        {visibleChips.map((chip, index) => (
          <li key={index} className={styles['chip']}>
            {chip}
          </li>
        ))}
      </ul>
      {canExpand && (
        <Button
          size={ButtonSize.Small}
          variant={ButtonVariant.Tertiary}
          classes={{
            button: styles['section-toggle'],
            textButtonText: styles['section-toggle-text'],
          }}
          aria-controls={listId}
          aria-expanded={isExpanded}
          onClick={(): void => setIsExpanded((current) => !current)}
        >
          {isExpanded
            ? formatMessage(messages.showLess)
            : formatMessage(messages.showMoreChips, { count: hiddenCount })}
        </Button>
      )}
    </div>
  );
}
