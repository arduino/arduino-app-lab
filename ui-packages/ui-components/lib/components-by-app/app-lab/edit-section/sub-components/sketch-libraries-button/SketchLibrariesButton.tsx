import { Library as AddLibraryIcon } from '@cloud-editor-mono/images/assets/icons';
import clsx from 'clsx';
import {
  ComponentProps,
  ReactElement,
  ReactNode,
  useId,
  useRef,
  useState,
} from 'react';
import {
  Dialog,
  DialogTrigger,
  Pressable,
  PressEvent,
  Tooltip,
  TooltipTrigger,
} from 'react-aria-components';

import {
  Button,
  ButtonAppearance,
  ButtonSize,
  ButtonVariant,
} from '../../../essential/button';
import { IconButton } from '../../../essential/icon-button';
import { Popover } from '../../../essential/popover';
import popoverStyles from '../../../essential/popover/popover.module.scss';
import styles from './sketch-libraries-button.module.scss';

export type SketchLibrariesPopover = {
  text: string;
  listItems?: string[];
  actionLabel: string;
  onAction: () => void;
};

type SketchLibrariesButtonProps = {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  isSelected?: boolean;
  Icon?: ComponentProps<typeof IconButton>['Icon'];
  variant?: ButtonVariant;
  size?: ButtonSize;
  // Disabled for now, but focusable: a focused button that turns `disabled`
  // loses focus, and this state passes on its own (a listing loading).
  unavailable?: boolean;
  // Given: the button is disabled and this popover says why and offers the fix.
  popover?: SketchLibrariesPopover;
};

interface SketchLibrariesPopoverContentProps {
  popover: SketchLibrariesPopover;
  onClose: () => void;
}

function SketchLibrariesPopoverContent({
  popover,
  onClose,
}: SketchLibrariesPopoverContentProps): ReactElement {
  return (
    <>
      <span>{popover.text}</span>
      {popover.listItems && (
        <ul className={styles['list']}>
          {popover.listItems.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      )}
      <Button
        variant={ButtonVariant.Tertiary}
        appearance={ButtonAppearance.Action}
        size={ButtonSize.Small}
        classes={{ button: styles['action'] }}
        onClick={(): void => {
          onClose();
          popover.onAction();
        }}
      >
        {popover.actionLabel}
      </Button>
    </>
  );
}

// One trigger in every state, so the focused button survives the popover's
// action enabling it.
export const SketchLibrariesButton: React.FC<SketchLibrariesButtonProps> = ({
  label,
  onClick,
  disabled = false,
  isSelected = false,
  Icon = AddLibraryIcon,
  variant = ButtonVariant.Secondary,
  size = ButtonSize.XSmall,
  unavailable = false,
  popover,
}: SketchLibrariesButtonProps) => {
  const [isTooltipOpen, setIsTooltipOpen] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const lastPressType = useRef<PressEvent['pointerType']>('mouse');
  const descriptionId = useId();
  const variantClass =
    variant === ButtonVariant.Tertiary
      ? styles['tertiary']
      : styles['secondary'];
  const buttonClass = popover ? variantClass : undefined;
  if (isDialogOpen && !popover) {
    setIsDialogOpen(false);
  }

  // A mouse or pen user already sees the popover on hover, so a click opens
  // nothing. Touch, keyboard and screen reader users have no hover: a press
  // opens the popover as a dialog, which lets them reach its action.
  const onDialogOpenChange = (open: boolean): void => {
    if (!open) {
      setIsDialogOpen(false);
      return;
    }
    const pressType = lastPressType.current;
    const isHoverPointer = pressType === 'mouse' || pressType === 'pen';
    setIsDialogOpen(!!popover && !isHoverPointer);
  };

  return (
    <div className={popover ? styles['with-popover'] : undefined}>
      <DialogTrigger isOpen={isDialogOpen} onOpenChange={onDialogOpenChange}>
        <TooltipTrigger
          isDisabled={!popover}
          isOpen={isTooltipOpen && !!popover}
          onOpenChange={setIsTooltipOpen}
          delay={300}
        >
          <Pressable
            onPressStart={(event): void => {
              lastPressType.current = event.pointerType;
            }}
          >
            <IconButton
              size={size}
              variant={variant}
              appearance={ButtonAppearance.LowContrast}
              Icon={Icon}
              label={label}
              aria-pressed={isSelected}
              hideTooltip={!!popover}
              onClick={popover || unavailable ? undefined : onClick}
              disabled={disabled}
              aria-disabled={!!popover || unavailable || undefined}
              aria-describedby={popover ? descriptionId : undefined}
              classes={{ button: buttonClass }}
            />
          </Pressable>
          <Tooltip
            placement="bottom"
            offset={4}
            className={clsx(popoverStyles['popover'], styles['popover'])}
          >
            <div className={styles['content']}>
              {popover && (
                <SketchLibrariesPopoverContent
                  popover={popover}
                  onClose={(): void => setIsTooltipOpen(false)}
                />
              )}
            </div>
          </Tooltip>
        </TooltipTrigger>
        <Popover className={styles['popover']}>
          <Dialog className={styles['content']}>
            {({ close }): ReactNode =>
              popover && (
                <SketchLibrariesPopoverContent
                  popover={popover}
                  onClose={close}
                />
              )
            }
          </Dialog>
        </Popover>
      </DialogTrigger>
      {popover && (
        <span id={descriptionId} hidden>
          {[popover.text, ...(popover.listItems ?? [])].join(' ')}
        </span>
      )}
    </div>
  );
};
