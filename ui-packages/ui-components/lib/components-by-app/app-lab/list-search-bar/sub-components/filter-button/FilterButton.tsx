import { OperationFilter } from '@cloud-editor-mono/images/assets/icons';
import { ReactElement, useId, useState } from 'react';
import { Dialog, DialogTrigger, Pressable } from 'react-aria-components';

import { Checkbox } from '../../../../../essential/checkbox';
import { useI18n } from '../../../../../i18n/useI18n';
import {
  ButtonAppearance,
  ButtonSize,
  ButtonVariant,
} from '../../../essential/button';
import { IconButton } from '../../../essential/icon-button';
import { Popover } from '../../../essential/popover';
import { countListFilters } from '../../listSearch';
import { ListFilterGroup, ListFilters } from '../../listSearchBar.type';
import { messages } from '../../messages';
import styles from './filter-button.module.scss';

const toggleOption = (
  filters: ListFilters,
  groupId: string,
  optionId: string,
  isSelected: boolean,
): ListFilters => {
  const current = filters[groupId] ?? [];
  const nextIds = isSelected
    ? [...current.filter((id) => id !== optionId), optionId]
    : current.filter((id) => id !== optionId);
  const next = { ...filters, [groupId]: nextIds };
  if (nextIds.length === 0) {
    delete next[groupId];
  }
  return next;
};

type FilterButtonProps = {
  groups: ListFilterGroup[];
  selected: ListFilters;
  onChange?: (next: ListFilters) => void;
};

export const FilterButton = ({
  groups,
  selected,
  onChange,
}: FilterButtonProps): ReactElement => {
  const { formatMessage } = useI18n();
  const [isOpen, setIsOpen] = useState(false);
  const countId = useId();
  const count = countListFilters(selected);
  const label = formatMessage(messages.filter);
  const countDescriptionId = count > 0 ? countId : undefined;

  return (
    <div className={styles['filter']}>
      <DialogTrigger isOpen={isOpen} onOpenChange={setIsOpen}>
        <Pressable>
          <IconButton
            label={label}
            Icon={OperationFilter}
            size={ButtonSize.XSmall}
            variant={ButtonVariant.Secondary}
            appearance={ButtonAppearance.LowContrast}
            hideTooltip={isOpen}
            aria-describedby={countDescriptionId}
            classes={{ button: styles['filter-button'] }}
          />
        </Pressable>
        <Popover
          placement="bottom end"
          offset={4}
          className={styles['filter-popover']}
        >
          <Dialog aria-label={label} className={styles['filter-dialog']}>
            {groups.map((group) => (
              <div
                key={group.id}
                role="group"
                aria-labelledby={`${countId}-${group.id}`}
                className={styles['filter-group']}
              >
                <span
                  id={`${countId}-${group.id}`}
                  className={styles['filter-group-label']}
                >
                  {group.label}
                </span>
                {group.options.map((option) => (
                  <Checkbox
                    key={option.id}
                    isSelected={(selected[group.id] ?? []).includes(option.id)}
                    onChange={(isSelected): void =>
                      onChange?.(
                        toggleOption(selected, group.id, option.id, isSelected),
                      )
                    }
                    classes={{
                      label: styles['filter-option'],
                      input: styles['filter-option-box'],
                    }}
                  >
                    <span className={styles['filter-option-label']}>
                      {option.label}
                    </span>
                  </Checkbox>
                ))}
              </div>
            ))}
          </Dialog>
        </Popover>
      </DialogTrigger>
      {count > 0 && (
        <>
          <span className={styles['badge']} aria-hidden="true">
            {count}
          </span>
          <span id={countId} hidden>
            {formatMessage(messages.activeFilters, { count })}
          </span>
        </>
      )}
    </div>
  );
};
