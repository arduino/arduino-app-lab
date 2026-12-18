import { ReactElement } from 'react';

import { useIsTruncated } from '../../../../../../common/hooks/useIsTruncated';
import { useTooltip } from '../../../../essential/tooltip';
import styles from './ai-models-table.module.scss';

interface AiModelTableNameProps {
  name: string;
  fullName: string;
  isInUse: boolean;
  isInstalled: boolean;
}

export function AiModelTableName({
  name,
  fullName,
  isInUse,
  isInstalled,
}: AiModelTableNameProps): ReactElement {
  const { ref, isTruncated } = useIsTruncated<HTMLSpanElement>(name);
  const {
    props: tooltipProps,
    renderTooltip,
    isTooltipVisible,
  } = useTooltip({
    content: fullName,
    ariaLabel: fullName,
  });
  const showTooltip = isTruncated && isTooltipVisible;

  return (
    <div
      {...tooltipProps}
      aria-describedby={
        isTruncated ? tooltipProps['aria-describedby'] : undefined
      }
      className={styles['model-name-container']}
    >
      <span
        ref={ref}
        className={styles['model-name']}
        data-in-use={isInUse || undefined}
        data-not-installed={!isInstalled || undefined}
      >
        {name}
      </span>
      {showTooltip && renderTooltip()}
    </div>
  );
}
