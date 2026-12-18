import { InfoIconOutline } from '@cloud-editor-mono/images/assets/icons';
import { ReactNode } from 'react';

import {
  Button,
  ButtonVariant,
} from '../../../components-by-app/app-lab/essential/button';
import { useI18n } from '../../../i18n/useI18n';
import { XSmall, XXSmall, XXXSmall } from '../../../typography';
import { AppLabDialog } from '../app-lab-dialog/AppLabDialog';
import { installBrickDialogMessages as messages } from '../messages';
import styles from './install-brick-dialog.module.scss';

export interface InstallBrickDialogBrick {
  id: string;
  name: string;
  // The version Install puts on the board.
  version: string;
  author: string;
  license?: string;
}

export type InstallBrickDialogLogic = () => {
  brick: InstallBrickDialogBrick | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  // Called on Install. The dialog closes at once; the host shows the progress.
  confirmAction: (brick: InstallBrickDialogBrick) => void;
  // Opens the Brick Registry README. Missing: its name is plain text.
  onOpenRegistryReadme?: () => void;
};

interface InstallBrickDialogProps {
  logic: InstallBrickDialogLogic;
}

export const InstallBrickDialog: React.FC<InstallBrickDialogProps> = ({
  logic,
}: InstallBrickDialogProps) => {
  const { brick, open, onOpenChange, confirmAction, onOpenRegistryReadme } =
    logic();
  const { formatMessage } = useI18n();

  if (!brick) {
    return null;
  }

  const strong = (chunks: ReactNode): ReactNode => <strong>{chunks}</strong>;
  const byline = brick.license
    ? formatMessage(messages.bylineWithLicense, {
        author: brick.author,
        license: brick.license,
        strong,
      })
    : formatMessage(messages.byline, { author: brick.author, strong });

  const registryReadmeLink = (chunks: ReactNode): ReactNode => {
    if (!onOpenRegistryReadme) {
      return chunks;
    }
    return (
      <button
        type="button"
        className={styles['notice-link']}
        onClick={onOpenRegistryReadme}
      >
        {chunks}
      </button>
    );
  };

  const handleInstall = (): void => {
    onOpenChange(false);
    confirmAction(brick);
  };

  return (
    <AppLabDialog
      open={open}
      onOpenChange={onOpenChange}
      closeable={false}
      isDismissable
      title={
        <span className={styles['header']}>
          <span className={styles['header-text']}>
            <span className={styles['title']}>
              {formatMessage(messages.title, {
                brickName: brick.name,
                version: brick.version,
              })}
            </span>
            <XXSmall className={styles['byline']}>{byline}</XXSmall>
          </span>
          <XXXSmall className={styles['badge']}>
            {formatMessage(messages.communityBadge)}
          </XXXSmall>
        </span>
      }
      onSubmit={handleInstall}
      footer={
        <>
          <Button
            variant={ButtonVariant.Secondary}
            onClick={(): void => onOpenChange(false)}
          >
            {formatMessage(messages.cancelButton)}
          </Button>
          <Button variant={ButtonVariant.Primary} type="submit" autoFocus>
            {formatMessage(messages.installButton)}
          </Button>
        </>
      }
      classes={{
        root: styles['root'],
        content: styles['content'],
        body: styles['body'],
      }}
    >
      <XSmall className={styles['description']}>
        {formatMessage(messages.description)}
      </XSmall>
      <div className={styles['notice']}>
        <InfoIconOutline aria-hidden="true" className={styles['notice-icon']} />
        <XXSmall className={styles['notice-text']}>
          {formatMessage(messages.communityNotice, {
            link: registryReadmeLink,
          })}
        </XXSmall>
      </div>
    </AppLabDialog>
  );
};
