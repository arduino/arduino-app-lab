import {
  CaretDown,
  Checkmark,
  Error as ErrorIcon,
} from '@cloud-editor-mono/images/assets/icons';
import clsx from 'clsx';
import { ReactElement, ReactNode } from 'react';
import {
  Button,
  composeRenderProps,
  Label,
  ListBox,
  ListBoxItem,
  Select as AriaSelect,
  SelectProps as AriaSelectProps,
  SelectValue,
} from 'react-aria-components';

import { InputSurface } from '../../../../essential/input/input.type';
import { Text, TextSize } from '../../../../typography';
import menuStyles from '../menu/menu.module.scss';
import { Popover } from '../popover';
import styles from './select.module.scss';

export type SelectItem = {
  id: string;
  label: string;
};

export interface SelectProps
  extends Omit<AriaSelectProps<SelectItem>, 'children' | 'items'> {
  items: SelectItem[];
  label?: string;
  size?: 'default' | 'small';
  outlined?: boolean;
  surface?: InputSurface;
  rounded?: boolean;
  error?: Error;
  renderValue?: (item: SelectItem) => ReactNode;
  renderLabel?: (item: SelectItem) => ReactNode;
  triggerId?: string;
  menuTitle?: string;
  popoverClassName?: string;
}

export const Select = ({
  items,
  label,
  size = 'default',
  outlined = false,
  surface = 'baseline',
  rounded = false,
  error,
  renderValue,
  renderLabel,
  triggerId,
  menuTitle,
  popoverClassName,
  className,
  placeholder = '',
  ...props
}: SelectProps): ReactElement => (
  <AriaSelect
    {...props}
    placeholder={placeholder}
    isInvalid={!!error || props.isInvalid}
    className={composeRenderProps(className, (cls) =>
      clsx(
        styles['select'],
        {
          [styles['small']]: size === 'small',
          [styles['outlined']]: outlined,
          [styles['on-below-1']]: !outlined && surface === 'below-1',
          [styles['rounded']]: rounded,
          [styles['has-label']]: !!label,
        },
        cls,
      ),
    )}
  >
    {label && <Label className={styles['label']}>{label}</Label>}
    <Button id={triggerId} className={styles['trigger']}>
      <SelectValue<SelectItem> className={styles['value']}>
        {({ selectedItem, defaultChildren }): ReactNode =>
          selectedItem && renderValue
            ? renderValue(selectedItem)
            : defaultChildren
        }
      </SelectValue>
      <CaretDown aria-hidden="true" className={styles['caret']} />
    </Button>
    {error && (
      <Text size={TextSize.XXXSmall} semibold className={styles['error']}>
        <ErrorIcon aria-hidden="true" className={styles['error-icon']} />
        {error.message}
      </Text>
    )}
    <Popover
      className={clsx(styles['popover'], popoverClassName)}
      offset={4}
      maxHeight={200}
    >
      {menuTitle && <div className={menuStyles['header']}>{menuTitle}</div>}
      <ListBox
        items={items}
        className={clsx(menuStyles['menu'], menuStyles['small'])}
      >
        {(item): ReactElement => (
          <ListBoxItem
            id={item.id}
            textValue={item.label}
            className={clsx(menuStyles['item'], styles['item'])}
          >
            {({ isSelected }): ReactElement => (
              <>
                <span className={menuStyles['text']}>
                  <span
                    className={clsx(menuStyles['label'], styles['label-text'])}
                  >
                    {renderLabel ? renderLabel(item) : item.label}
                  </span>
                </span>
                {isSelected && (
                  <Checkmark
                    aria-hidden="true"
                    className={menuStyles['icon']}
                  />
                )}
              </>
            )}
          </ListBoxItem>
        )}
      </ListBox>
    </Popover>
  </AriaSelect>
);
