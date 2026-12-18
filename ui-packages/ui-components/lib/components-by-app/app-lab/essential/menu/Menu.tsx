import {
  Checkmark,
  ChevronRight,
} from '@cloud-editor-mono/images/assets/icons';
import clsx from 'clsx';
import { FC, ReactElement, ReactNode, SVGProps } from 'react';
import {
  composeRenderProps,
  Header,
  HeaderProps,
  Keyboard,
  Menu as AriaMenu,
  MenuItem as AriaMenuItem,
  MenuItemProps as AriaMenuItemProps,
  MenuProps as AriaMenuProps,
  MenuSection as AriaMenuSection,
  MenuSectionProps as AriaMenuSectionProps,
  Separator,
  SeparatorProps,
  Text,
} from 'react-aria-components';

import styles from './menu.module.scss';

export type MenuSize = 'default' | 'small';

export interface MenuProps<T> extends AriaMenuProps<T> {
  size?: MenuSize;
}

export function Menu<T extends object>({
  size = 'default',
  className,
  ...props
}: MenuProps<T>): ReactElement {
  return (
    <AriaMenu
      {...props}
      className={composeRenderProps(className, (cls) =>
        clsx(styles['menu'], size === 'small' && styles['small'], cls),
      )}
    />
  );
}

export interface MenuItemProps<T> extends AriaMenuItemProps<T> {
  icon?: FC<SVGProps<SVGSVGElement>>;
  description?: ReactNode;
  shortcut?: string;
  trailing?: ReactNode;
  isDestructive?: boolean;
  selectionIndicator?: 'checkmark' | 'none';
}

export function MenuItem<T extends object>({
  icon: Icon,
  description,
  shortcut,
  trailing,
  isDestructive = false,
  selectionIndicator = 'checkmark',
  textValue,
  className,
  children,
  ...props
}: MenuItemProps<T>): ReactElement {
  return (
    <AriaMenuItem
      {...props}
      textValue={
        textValue ?? (typeof children === 'string' ? children : undefined)
      }
      className={composeRenderProps(className, (cls) =>
        clsx(styles['item'], isDestructive && styles['destructive'], cls),
      )}
    >
      {composeRenderProps(children, (label, { isSelected, hasSubmenu }) => (
        <>
          {Icon && <Icon aria-hidden="true" className={styles['icon']} />}
          <span className={styles['text']}>
            <Text slot="label" className={styles['label']}>
              {label}
            </Text>
            {description && (
              <Text slot="description" className={styles['description']}>
                {description}
              </Text>
            )}
          </span>
          {shortcut && (
            <Keyboard className={styles['shortcut']}>{shortcut}</Keyboard>
          )}
          {trailing && <span className={styles['trailing']}>{trailing}</span>}
          {selectionIndicator === 'checkmark' && isSelected && (
            <Checkmark aria-hidden="true" className={styles['icon']} />
          )}
          {hasSubmenu && (
            <ChevronRight aria-hidden="true" className={styles['icon']} />
          )}
        </>
      ))}
    </AriaMenuItem>
  );
}

export function MenuSection<T extends object>({
  className,
  ...props
}: AriaMenuSectionProps<T>): ReactElement {
  return (
    <AriaMenuSection
      {...props}
      className={clsx(styles['section'], className)}
    />
  );
}

export const MenuHeader: FC<HeaderProps> = ({
  className,
  ...props
}: HeaderProps) => (
  <Header {...props} className={clsx(styles['header'], className)} />
);

export const MenuSeparator: FC<SeparatorProps> = ({
  className,
  ...props
}: SeparatorProps) => (
  <Separator {...props} className={clsx(styles['separator'], className)} />
);
