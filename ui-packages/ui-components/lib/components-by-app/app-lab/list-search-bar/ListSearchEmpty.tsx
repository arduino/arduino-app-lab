import clsx from 'clsx';
import { ReactElement } from 'react';

import { useI18n } from '../../../i18n/useI18n';
import styles from './list-search-bar.module.scss';
import { messages } from './messages';

type ListSearchEmptyProps = {
  // Plural noun of the list, already translated: "Bricks", "sketch libraries".
  items: string;
  query: string;
  className?: string;
};

export const ListSearchEmpty = ({
  items,
  query,
  className,
}: ListSearchEmptyProps): ReactElement => {
  const { formatMessage } = useI18n();

  if (query.trim() === '') {
    return (
      <div role="status" className={clsx(styles['empty'], className)}>
        <p className={styles['empty-title']}>
          {formatMessage(messages.noFilterMatch, { items })}
        </p>
      </div>
    );
  }

  return (
    <div role="status" className={clsx(styles['empty'], className)}>
      <p className={styles['empty-title']}>
        {formatMessage(messages.noMatch, { items, query })}
      </p>
      <p className={styles['empty-hint']}>
        {formatMessage(messages.noMatchHint)}
      </p>
    </div>
  );
};
