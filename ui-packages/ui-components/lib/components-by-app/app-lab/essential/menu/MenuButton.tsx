import { ThreeDots } from '@cloud-editor-mono/images/assets/icons';
import { ComponentPropsWithoutRef, forwardRef, useContext } from 'react';
import { Pressable, RootMenuTriggerStateContext } from 'react-aria-components';

import { ButtonAppearance, ButtonSize, ButtonVariant } from '../button';
import { IconButton } from '../icon-button';

type IconButtonProps = ComponentPropsWithoutRef<typeof IconButton>;

export type MenuButtonProps = Omit<IconButtonProps, 'Icon'> & {
  Icon?: IconButtonProps['Icon'];
};

export const MenuButton = forwardRef<HTMLButtonElement, MenuButtonProps>(
  (
    {
      Icon = ThreeDots,
      size = ButtonSize.XSmall,
      variant = ButtonVariant.Tertiary,
      appearance = ButtonAppearance.LowContrast,
      hideTooltip,
      ...props
    },
    ref,
  ) => {
    const menuState = useContext(RootMenuTriggerStateContext);

    return (
      <Pressable isDisabled={props.disabled}>
        <IconButton
          {...props}
          Icon={Icon}
          size={size}
          variant={variant}
          appearance={appearance}
          hideTooltip={hideTooltip || menuState?.isOpen}
          ref={ref}
        />
      </Pressable>
    );
  },
);

MenuButton.displayName = 'MenuButton';
