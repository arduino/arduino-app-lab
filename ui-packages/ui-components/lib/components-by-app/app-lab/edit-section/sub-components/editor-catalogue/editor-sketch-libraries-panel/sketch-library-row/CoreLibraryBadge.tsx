import { ReactElement } from 'react';

import { useI18n } from '../../../../../../../i18n/useI18n';
import { XXXSmall } from '../../../../../../../typography';
import { useTooltip } from '../../../../../essential/tooltip';
import { messages } from '../../../../messages';
import styles from '../editor-sketch-libraries-panel.module.scss';

interface CoreLibraryBadgeProps {
  boardType?: string;
}

export const useCoreLibraryText = (boardType?: string): string => {
  const { formatMessage } = useI18n();
  return formatMessage(messages.coreLibraryTooltip, {
    boardModel: boardType || formatMessage(messages.coreLibraryBoardFallback),
  });
};

export function CoreLibraryBadge({
  boardType,
}: CoreLibraryBadgeProps): ReactElement {
  const { formatMessage } = useI18n();
  const { props: tooltipProps, renderTooltip } = useTooltip({
    content: useCoreLibraryText(boardType),
  });
  return (
    <>
      <span {...tooltipProps} className={styles['core-badge-trigger']}>
        <XXXSmall className={styles['core-badge']}>
          {formatMessage(messages.coreLibrary)}
        </XXXSmall>
      </span>
      {renderTooltip()}
    </>
  );
}
