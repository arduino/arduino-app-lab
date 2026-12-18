import { useI18n } from '../../../../../i18n/useI18n';
import { messages } from '../../messages';
import { SketchLibrariesPopover } from '../sketch-libraries-button/SketchLibrariesButton';

// File names, shown as they are on disk.
const SKETCH_FILE_NAMES = ['sketch.ino', 'sketch.yaml'];

interface UseSketchLibrariesPopoverParams {
  isReadOnly: boolean;
  hasSketch?: boolean;
  boardOffline: boolean;
  boardType?: string;
  addSketch: () => void;
  openNetworkSettings: () => void;
}

export const useSketchLibrariesPopover = ({
  isReadOnly,
  hasSketch,
  boardOffline,
  boardType,
  addSketch,
  openNetworkSettings,
}: UseSketchLibrariesPopoverParams): SketchLibrariesPopover | undefined => {
  const { formatMessage } = useI18n();

  if (isReadOnly) {
    return undefined;
  }
  // No sketch takes priority: creating one needs no internet.
  if (hasSketch === false) {
    return {
      text: formatMessage(messages.noSketchPopoverText),
      listItems: SKETCH_FILE_NAMES,
      actionLabel: formatMessage(messages.addSketchFolderButton),
      onAction: addSketch,
    };
  }
  const sketchIsOffline = hasSketch === true && boardOffline;
  if (sketchIsOffline) {
    return {
      text: formatMessage(messages.offlinePopoverText, {
        boardType:
          boardType || formatMessage(messages.offlinePopoverBoardFallback),
      }),
      actionLabel: formatMessage(messages.offlinePopoverConnectButton),
      onAction: openNetworkSettings,
    };
  }
  return undefined;
};
