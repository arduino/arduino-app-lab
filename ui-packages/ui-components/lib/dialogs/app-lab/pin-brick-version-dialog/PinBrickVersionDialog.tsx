import { IconOperationPinNormal } from '@cloud-editor-mono/images/assets/icons';

import { useI18n } from '../../../i18n/useI18n';
import { BrickVersionDialog } from '../brick-version-dialog/BrickVersionDialog';
import { pinBrickVersionDialogMessages as messages } from '../messages';

export interface PinBrickVersionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  brickName: string;
  appName: string;
  version: string;
  // false: the version is installed before the pin.
  isInstalled: boolean;
  onConfirm: () => Promise<void> | void;
}

export const PinBrickVersionDialog: React.FC<PinBrickVersionDialogProps> = ({
  open,
  onOpenChange,
  brickName,
  appName,
  version,
  isInstalled,
  onConfirm,
}: PinBrickVersionDialogProps) => {
  const { formatMessage } = useI18n();
  const description = formatMessage(messages.bodyDescription, {
    appName,
    version,
  });
  const dialogDescription = isInstalled
    ? description
    : `${formatMessage(messages.willInstall, { version })} ${description}`;
  const confirmLabel = isInstalled
    ? formatMessage(messages.pinButton, { version })
    : formatMessage(messages.installAndPinButton);

  return (
    <BrickVersionDialog
      open={open}
      onOpenChange={onOpenChange}
      title={formatMessage(messages.dialogTitle)}
      Icon={IconOperationPinNormal}
      bodyTitle={formatMessage(messages.bodyTitle, {
        brickName,
        version,
        appName,
      })}
      description={dialogDescription}
      confirmLabel={confirmLabel}
      onConfirm={onConfirm}
    />
  );
};
