import { MediaLibraryBooksNormal } from '@cloud-editor-mono/images/assets/icons';
import { useState } from 'react';

import {
  Button,
  ButtonAppearance,
  ButtonVariant,
} from '../../../components-by-app/app-lab';
import { useI18n } from '../../../i18n/useI18n';
import { Medium, XSmall } from '../../../typography';
import { AppLabDialog } from '../app-lab-dialog/AppLabDialog';
import { deleteSketchLibraryDialogMessages as messages } from '../messages';
import styles from './delete-sketch-library-dialog.module.scss';

export interface DeleteSketchLibraryDialogProps {
  libraryName: string | undefined;
  appName?: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  confirmAction: () => Promise<boolean>;
}

export const DeleteSketchLibraryDialog: React.FC<
  DeleteSketchLibraryDialogProps
> = ({
  libraryName,
  appName,
  open,
  onOpenChange,
  confirmAction,
}: DeleteSketchLibraryDialogProps) => {
  const [loading, setLoading] = useState(false);
  const { formatMessage } = useI18n();

  const bodyTitle = appName
    ? formatMessage(messages.removeFromAppBodyTitle, { libraryName, appName })
    : formatMessage(messages.dialogBodyTitle, { libraryName });
  const bodyDescription = appName
    ? formatMessage(messages.removeFromAppBodyDescription, { appName })
    : formatMessage(messages.dialogBodyDescription);
  const actionButtonClasses = { button: styles['action-button'] };
  const dialogClasses = { body: styles['body'], footer: styles['footer'] };

  const handleDelete = async (): Promise<void> => {
    setLoading(true);
    try {
      const result = await confirmAction();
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
      title={formatMessage(messages.dialogTitle)}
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
            {formatMessage(messages.removeButton)}
          </Button>
        </>
      }
      classes={dialogClasses}
    >
      <MediaLibraryBooksNormal
        aria-hidden="true"
        className={styles['body-icon']}
      />
      <Medium className={styles['body-title']}>{bodyTitle}</Medium>
      <XSmall className={styles['body-description']}>{bodyDescription}</XSmall>
    </AppLabDialog>
  );
};
