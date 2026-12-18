import {
  Bin,
  OperationBinFilled,
} from '@cloud-editor-mono/images/assets/icons';
import { useState } from 'react';

import {
  Button,
  ButtonAppearance,
  ButtonVariant,
} from '../../../components-by-app/app-lab';
import { useI18n } from '../../../i18n/useI18n';
import { Medium, XSmall } from '../../../typography';
import { AppLabDialog } from '../app-lab-dialog/AppLabDialog';
import { uninstallBrickDialogMessages as messages } from '../messages';
import styles from './uninstall-brick-dialog.module.scss';

export interface UninstallBrickDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  brickName: string;
  boardName?: string;
  isUsedByApps: boolean;
  // The total size of the installed versions, formatted. Unknown: not shown.
  size?: string;
  onConfirm: () => Promise<void> | void;
}

export const UninstallBrickDialog: React.FC<UninstallBrickDialogProps> = ({
  open,
  onOpenChange,
  brickName,
  boardName,
  isUsedByApps,
  size,
  onConfirm,
}: UninstallBrickDialogProps) => {
  const { formatMessage } = useI18n();

  const [isPending, setIsPending] = useState(false);
  // The uninstall refetches the versions before the dialog closes, and the
  // live size drops to 0. The text shown at confirm stays until the next open.
  const [confirmedDescription, setConfirmedDescription] = useState<string>();
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setConfirmedDescription(undefined);
    }
  }

  const usedByApps = String(isUsedByApps);
  let liveDescription: string;
  if (size) {
    liveDescription = formatMessage(messages.bodyDescriptionWithSize, {
      boardName: boardName ?? formatMessage(messages.theBoard),
      size,
      usedByApps,
    });
  } else if (boardName) {
    liveDescription = formatMessage(messages.bodyDescriptionWithBoard, {
      boardName,
      usedByApps,
    });
  } else {
    liveDescription = formatMessage(messages.bodyDescription, { usedByApps });
  }
  const description = confirmedDescription ?? liveDescription;

  const handleUninstall = async (): Promise<void> => {
    setConfirmedDescription(liveDescription);
    setIsPending(true);
    try {
      await onConfirm();
      onOpenChange(false);
    } catch (error) {
      // The dialog stays open; the host reports the failure.
      console.error(error);
      setConfirmedDescription(undefined);
    } finally {
      setIsPending(false);
    }
  };

  return (
    <AppLabDialog
      open={open}
      onOpenChange={onOpenChange}
      title={formatMessage(messages.dialogTitle)}
      onSubmit={handleUninstall}
      footer={
        <>
          <Button
            variant={ButtonVariant.Secondary}
            onClick={(): void => onOpenChange(false)}
          >
            {formatMessage(messages.cancelButton)}
          </Button>
          <Button
            variant={ButtonVariant.Secondary}
            appearance={ButtonAppearance.Destructive}
            loading={isPending}
            Icon={Bin}
            iconPosition="right"
            type="submit"
            autoFocus
          >
            {formatMessage(messages.confirmButton)}
          </Button>
        </>
      }
      classes={{
        root: styles['root'],
        content: styles['content'],
        body: styles['body'],
      }}
    >
      <OperationBinFilled aria-hidden="true" className={styles['body-icon']} />
      <Medium className={styles['body-title']}>
        {formatMessage(messages.bodyTitle, { brickName })}
      </Medium>
      <XSmall className={styles['body-description']}>{description}</XSmall>
    </AppLabDialog>
  );
};
