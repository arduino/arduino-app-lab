import {
  OperationSortAsc,
  OperationSortDesc,
} from '@cloud-editor-mono/images/assets/icons';
import { ReactElement } from 'react';

import { useI18n } from '../../../../../i18n/useI18n';
import {
  ButtonAppearance,
  ButtonSize,
  ButtonVariant,
} from '../../../essential/button';
import { IconButton } from '../../../essential/icon-button';
import { ListSortOrder } from '../../listSearchBar.type';
import { messages } from '../../messages';
import styles from './sort-button.module.scss';

type SortButtonProps = {
  order: ListSortOrder;
  onChange?: (order: ListSortOrder) => void;
};

export const SortButton = ({
  order,
  onChange,
}: SortButtonProps): ReactElement => {
  const { formatMessage } = useI18n();
  const sortIcon = order === 'desc' ? OperationSortDesc : OperationSortAsc;
  const nextOrder = order === 'asc' ? 'desc' : 'asc';

  return (
    <IconButton
      label={formatMessage(messages.sort, { order })}
      Icon={sortIcon}
      size={ButtonSize.XSmall}
      variant={ButtonVariant.Secondary}
      appearance={ButtonAppearance.LowContrast}
      onClick={(): void => onChange?.(nextOrder)}
      classes={{ button: styles['sort-button'] }}
    />
  );
};
