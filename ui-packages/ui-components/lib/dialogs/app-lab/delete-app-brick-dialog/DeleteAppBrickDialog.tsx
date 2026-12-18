import { Brick } from '@cloud-editor-mono/images/assets/icons';
import {
  AppBrickListItem,
  isLocalBrick,
} from '@cloud-editor-mono/infrastructure';
import { ReactNode, useState } from 'react';

import {
  Button,
  ButtonAppearance,
  ButtonVariant,
} from '../../../components-by-app/app-lab';
import { useI18n } from '../../../i18n/useI18n';
import { Medium, XSmall } from '../../../typography';
import { AppLabDialog } from '../app-lab-dialog/AppLabDialog';
import { deleteAppBrickDialogMessages as messages } from '../messages';
import styles from './delete-app-brick-dialog.module.scss';

export type DeleteAppBrickDialogLogic = () => {
  brick: AppBrickListItem | null;
  appName?: string;
  // false: the Brick is not installed, so it is not on the board to stay.
  isOnBoard?: boolean;
  open: boolean;
  confirmAction: (brickId: string) => Promise<boolean>;
  onOpenChange: (open: boolean) => void;
};

type DeleteAppBrickDialogProps = { logic: DeleteAppBrickDialogLogic };

export const DeleteAppBrickDialog: React.FC<DeleteAppBrickDialogProps> = ({
  logic,
}: DeleteAppBrickDialogProps) => {
  const {
    brick,
    appName,
    isOnBoard = true,
    open,
    confirmAction,
    onOpenChange,
  } = logic();
  const [loading, setLoading] = useState(false);

  const { formatMessage } = useI18n();

  const isCustomBrick = !!brick && isLocalBrick(brick);
  const dialogTitle = isCustomBrick
    ? messages.customBrickDialogTitle
    : messages.dialogTitle;
  let bodyTitle = formatMessage(messages.dialogBodyTitle);
  let bodyDescription: ReactNode = formatMessage(
    messages.dialogBodyDescription,
  );
  if (isCustomBrick) {
    bodyTitle = formatMessage(messages.customBrickBodyTitle, {
      brickName: brick.name,
    });
    bodyDescription = formatMessage(messages.customBrickBodyDescription, {
      brickName: brick.name,
      strong: (chunks: ReactNode) => <strong>{chunks}</strong>,
    });
  } else if (brick && appName) {
    bodyTitle = formatMessage(messages.removeFromAppBodyTitle, {
      brickName: brick.name,
      appName,
    });
    bodyDescription = formatMessage(
      isOnBoard
        ? messages.removeFromAppBodyDescription
        : messages.removeNotInstalledFromAppBodyDescription,
      { appName },
    );
  }
  const confirmButton = isCustomBrick
    ? messages.confirmButton
    : messages.removeButton;
  const actionButtonClasses = { button: styles['action-button'] };
  const dialogClasses = {
    root: isCustomBrick ? styles['root'] : undefined,
    content: isCustomBrick ? styles['content'] : undefined,
    body: styles['body'],
    footer: styles['footer'],
  };

  const handleDelete = async (): Promise<void> => {
    if (!brick?.id) return;
    setLoading(true);
    try {
      const result = await confirmAction(brick.id);
      if (result) {
        onOpenChange(false);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppLabDialog
      open={open}
      onOpenChange={onOpenChange}
      title={formatMessage(dialogTitle)}
      onSubmit={handleDelete}
      footer={
        <>
          <Button
            variant={ButtonVariant.Secondary}
            onClick={(): void => onOpenChange(false)}
            classes={actionButtonClasses}
          >
            {formatMessage(messages.cancelButton)}
          </Button>
          <Button
            variant={ButtonVariant.Primary}
            appearance={ButtonAppearance.Destructive}
            classes={actionButtonClasses}
            loading={loading}
            type="submit"
            autoFocus
          >
            {formatMessage(confirmButton)}
          </Button>
        </>
      }
      classes={dialogClasses}
    >
      <Brick
        aria-hidden="true"
        className={styles['body-icon']}
        viewBox="-2 -2.5 16 16"
      />
      <Medium className={styles['body-title']}>{bodyTitle}</Medium>
      <XSmall className={styles['body-description']}>{bodyDescription}</XSmall>
    </AppLabDialog>
  );
};
