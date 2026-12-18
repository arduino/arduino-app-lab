import {
  OnboardingBack,
  OnboardingNext,
} from '@cloud-editor-mono/images/assets/icons';
import { ElementType, MouseEvent, MouseEventHandler, ReactNode } from 'react';
import { TooltipRenderProps } from 'react-joyride';

import { Button } from '../essential/button';
import { IconButton } from '../essential/icon-button';
import { Small, XSmall } from '../typography';
import styles from './onboarding.module.scss';

// IconButton reports a press without a DOM event. react-joyride's handlers
// only call preventDefault on the event they receive.
const toPressHandler = (onClick: MouseEventHandler<HTMLElement>) => (): void =>
  onClick(new window.MouseEvent('click') as unknown as MouseEvent<HTMLElement>);

// react-joyride also puts the step's label in `children`, which the icon buttons
// would render next to their icon; its types do not declare that field. The rest
// has to survive: joyride focuses `[data-action=primary]` when a step opens.
const withoutLabel = ({
  children: _label,
  ...rest
}: TooltipRenderProps['backProps'] & { children?: ReactNode }): Omit<
  TooltipRenderProps['backProps'],
  'children'
> => rest;

const Tooltip: ElementType<TooltipRenderProps> = (
  props: TooltipRenderProps,
) => {
  const {
    index,
    step,
    isLastStep,
    skipProps,
    backProps,
    primaryProps,
    tooltipProps,
    size,
  } = props;
  const { onClick: onBack, ...backButtonProps } = withoutLabel(backProps);
  const { onClick: onPrimary, ...primaryButtonProps } =
    withoutLabel(primaryProps);

  return (
    <div {...tooltipProps} className={styles['tooltip']}>
      <div className={styles['tooltip-content']}>
        <div className={styles['tooltip-header']}>
          <Small bold>{step.title}</Small>
          <XSmall>{step.content}</XSmall>
        </div>
        <div className={styles['tooltip-footer']}>
          <Button
            {...skipProps}
            classes={{
              button: styles['tooltip-skip'],
            }}
          >
            <Small>{skipProps.title}</Small>
          </Button>
          <div className={styles['tooltip-actions']}>
            <XSmall>
              {index + 1} / {size}
            </XSmall>
            <div className={styles['tooltip-buttons']}>
              <IconButton
                label={'back'}
                Icon={OnboardingBack}
                isDisabled={index === 0}
                {...backButtonProps}
                onPress={toPressHandler(onBack)}
              />
              <IconButton
                label={'next'}
                Icon={OnboardingNext}
                isDisabled={isLastStep}
                {...primaryButtonProps}
                onPress={toPressHandler(onPrimary)}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Tooltip;
