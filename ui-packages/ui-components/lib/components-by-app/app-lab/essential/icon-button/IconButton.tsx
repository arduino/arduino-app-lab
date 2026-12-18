import clsx from 'clsx';
import React, { ReactElement } from 'react';

import buttonStyles from '../button/button.module.scss';
import {
  ButtonAppearance,
  ButtonSize,
  ButtonVariant,
} from '../button/Button.type';
import { useTooltip } from '../tooltip';
import styles from './icon-button.module.scss';

type IconButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  label: string;
  Icon: React.FC<React.SVGProps<SVGSVGElement>>;
  variant?: ButtonVariant;
  appearance?: ButtonAppearance;
  size?: ButtonSize;
  classes?: {
    container?: string;
    button?: string;
    icon?: string;
  };
  hideTooltip?: boolean;
  // Defaults to `label`. Set it when the accessible name needs more context
  // than the visible tooltip.
  tooltip?: string;
};

export const IconButton = React.forwardRef(
  (
    props: IconButtonProps,
    ref: React.ForwardedRef<HTMLButtonElement | null>,
  ) => {
    const {
      label,
      Icon,
      classes,
      variant = ButtonVariant.Primary,
      appearance = ButtonAppearance.Action,
      size = ButtonSize.Small,
      hideTooltip = false,
      tooltip,
      ...buttonProps
    } = props;

    const buttonRef = React.useRef<HTMLButtonElement | null>(null);

    const {
      props: tooltipProps,
      renderTooltip,
      setShowTooltip,
    } = useTooltip({
      content: tooltip ?? label,
    });

    React.useImperativeHandle(ref, () => buttonRef.current!);

    const renderIconButton = (): ReactElement => (
      <button
        tabIndex={0}
        {...buttonProps}
        type={buttonProps.type || 'button'}
        ref={buttonRef}
        className={clsx(
          buttonStyles['button'], // Base button styling
          styles['icon-button'], // Overrides for Icon Button specifics
          {
            [buttonStyles['primary']]: variant === ButtonVariant.Primary,
            [buttonStyles['secondary']]: variant === ButtonVariant.Secondary,
            [buttonStyles['tertiary']]: variant === ButtonVariant.Tertiary,
            [buttonStyles['destructive']]:
              appearance === ButtonAppearance.Destructive,
            [buttonStyles['action']]: appearance === ButtonAppearance.Action,
            [buttonStyles['low-contrast']]:
              appearance === ButtonAppearance.LowContrast,
            [styles['xx-small']]: size === ButtonSize.XXSmall,
            [styles['x-small']]: size === ButtonSize.XSmall,
            [styles['small']]: size === ButtonSize.Small,
            [styles['large']]: size === ButtonSize.Large,
            // `aria-disabled` keeps the button focusable, for a popover that
            // explains why it is disabled.
            [buttonStyles['disabled']]:
              buttonProps.disabled ||
              buttonProps['aria-disabled'] === true ||
              buttonProps['aria-disabled'] === 'true',
          },
          classes?.button,
        )}
        aria-label={label}
        aria-describedby={buttonProps['aria-describedby'] ?? label}
        onClick={(e): void => {
          buttonProps?.onClick?.(e);
          setShowTooltip(false);
        }}
      >
        <Icon aria-hidden="true" focusable="false" className={classes?.icon} />
        <span className="visually-hidden">{label}</span>
      </button>
    );

    return (
      <div {...tooltipProps} className={classes?.container}>
        {renderIconButton()}
        {!hideTooltip && renderTooltip()}
      </div>
    );
  },
);

IconButton.displayName = 'IconButton';
