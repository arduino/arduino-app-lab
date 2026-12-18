import { TechnologyVersion } from '@cloud-editor-mono/images/assets/icons';

import { useI18n } from '../../../i18n/useI18n';
import { BrickVersionDialog } from '../brick-version-dialog/BrickVersionDialog';
import { useLatestBrickVersionDialogMessages as messages } from '../messages';

export interface UseLatestBrickVersionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  brickName: string;
  onConfirm: () => Promise<void> | void;
}

export const UseLatestBrickVersionDialog: React.FC<
  UseLatestBrickVersionDialogProps
> = ({
  open,
  onOpenChange,
  brickName,
  onConfirm,
}: UseLatestBrickVersionDialogProps) => {
  const { formatMessage } = useI18n();

  return (
    <BrickVersionDialog
      open={open}
      onOpenChange={onOpenChange}
      title={formatMessage(messages.dialogTitle)}
      Icon={TechnologyVersion}
      bodyTitle={formatMessage(messages.bodyTitle, { brickName })}
      description={formatMessage(messages.bodyDescription)}
      confirmLabel={formatMessage(messages.confirmButton)}
      onConfirm={onConfirm}
    />
  );
};
