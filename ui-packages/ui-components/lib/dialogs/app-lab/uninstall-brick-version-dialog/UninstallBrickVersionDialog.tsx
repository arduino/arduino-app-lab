import {
  Bin,
  OperationBinFilled,
} from '@cloud-editor-mono/images/assets/icons';

import { useI18n } from '../../../i18n/useI18n';
import { BrickVersionDialog } from '../brick-version-dialog/BrickVersionDialog';
import { uninstallBrickVersionDialogMessages as messages } from '../messages';

export interface UninstallBrickVersionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  brickName: string;
  version: string;
  // Already formatted, e.g. "1.2 GB".
  // Formatted. undefined: unknown, and the texts leave it out.
  size?: string;
  boardName?: string;
  // undefined: not known which Apps use the version.
  isUsedByApps?: boolean;
  // The last installed version: uninstalling it uninstalls the Brick.
  isLastInstalled: boolean;
  onConfirm: () => Promise<void> | void;
}

export const UninstallBrickVersionDialog: React.FC<
  UninstallBrickVersionDialogProps
> = ({
  open,
  onOpenChange,
  brickName,
  version,
  size,
  boardName,
  isUsedByApps,
  isLastInstalled,
  onConfirm,
}: UninstallBrickVersionDialogProps) => {
  const { formatMessage } = useI18n();
  const board = boardName ?? formatMessage(messages.theBoard);
  const values = {
    size,
    hasSize: String(!!size),
    boardName: board,
    usedByApps: String(!!isUsedByApps),
  };

  let description: string;
  switch (true) {
    case isLastInstalled:
      description = formatMessage(messages.lastVersionDescription, values);
      break;
    case isUsedByApps === undefined:
      description = formatMessage(messages.unknownUsageDescription, values);
      break;
    case isUsedByApps:
      description = formatMessage(messages.usedDescription, values);
      break;
    default:
      description = formatMessage(messages.notUsedDescription, values);
  }

  return (
    <BrickVersionDialog
      open={open}
      onOpenChange={onOpenChange}
      title={formatMessage(messages.dialogTitle)}
      Icon={OperationBinFilled}
      bodyTitle={formatMessage(messages.bodyTitle, { brickName, version })}
      description={description}
      confirmLabel={formatMessage(messages.confirmButton)}
      ConfirmIcon={Bin}
      isDestructive
      onConfirm={onConfirm}
    />
  );
};
