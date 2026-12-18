import clsx from 'clsx';
import { FC, SVGProps, useState } from 'react';

import {
  Button,
  ButtonAppearance,
  ButtonVariant,
} from '../../../components-by-app/app-lab';
import { useI18n } from '../../../i18n/useI18n';
import { Medium, XSmall } from '../../../typography';
import { AppLabDialog } from '../app-lab-dialog/AppLabDialog';
import { brickVersionDialogMessages as messages } from '../messages';
import styles from './brick-version-dialog.module.scss';

export interface BrickVersionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  Icon: FC<SVGProps<SVGSVGElement>>;
  bodyTitle: string;
  description: string;
  confirmLabel: string;
  ConfirmIcon?: FC;
  isDestructive?: boolean;
  onConfirm: () => Promise<void> | void;
}

// The confirmation layout shared by the Brick version dialogs.
export const BrickVersionDialog: React.FC<BrickVersionDialogProps> = ({
  open,
  onOpenChange,
  title,
  Icon,
  bodyTitle,
  description,
  confirmLabel,
  ConfirmIcon,
  isDestructive = false,
  onConfirm,
}: BrickVersionDialogProps) => {
  const { formatMessage } = useI18n();
  const [isPending, setIsPending] = useState(false);

  const handleConfirm = async (): Promise<void> => {
    setIsPending(true);
    try {
      await onConfirm();
      onOpenChange(false);
    } catch (error) {
      // The dialog stays open; the host reports the failure.
      console.error(error);
    } finally {
      setIsPending(false);
    }
  };

  // The action cannot be stopped once it starts, so the dialog stays open
  // until it ends.
  const handleOpenChange = (nextOpen: boolean): void => {
    if (isPending && !nextOpen) {
      return;
    }
    onOpenChange(nextOpen);
  };

  const confirmVariant = isDestructive
    ? ButtonVariant.Secondary
    : ButtonVariant.Primary;
  const confirmAppearance = isDestructive
    ? ButtonAppearance.Destructive
    : undefined;

  return (
    <AppLabDialog
      open={open}
      onOpenChange={handleOpenChange}
      isDismissable={!isPending}
      title={title}
      onSubmit={handleConfirm}
      footer={
        <>
          <Button
            variant={ButtonVariant.Secondary}
            disabled={isPending}
            onClick={(): void => handleOpenChange(false)}
          >
            {formatMessage(messages.cancelButton)}
          </Button>
          <Button
            variant={confirmVariant}
            appearance={confirmAppearance}
            loading={isPending}
            Icon={ConfirmIcon}
            iconPosition="right"
            type="submit"
            // Button also renders its children in a visually hidden span when
            // it has an Icon, so without a label the name reads twice.
            aria-label={confirmLabel}
            autoFocus
          >
            {confirmLabel}
          </Button>
        </>
      }
      classes={{
        root: styles['root'],
        content: styles['content'],
        body: styles['body'],
      }}
    >
      <Icon
        aria-hidden="true"
        className={clsx(styles['body-icon'], {
          [styles['body-icon-destructive']]: isDestructive,
        })}
      />
      <Medium className={styles['body-title']}>{bodyTitle}</Medium>
      <XSmall className={styles['body-description']}>{description}</XSmall>
    </AppLabDialog>
  );
};
