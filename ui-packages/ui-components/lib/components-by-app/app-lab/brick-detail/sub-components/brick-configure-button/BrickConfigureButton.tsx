import { BrickSettings as BrickSettingsIcon } from '@cloud-editor-mono/images/assets/icons';

import { useI18n } from '../../../../../i18n/useI18n';
import { Button, ButtonSize, ButtonVariant } from '../../../essential/button';
import { useTooltip } from '../../../essential/tooltip';
import { messages } from '../../messages';

export interface BrickConfigureButtonProps {
  onConfigure: () => void;
}

export const BrickConfigureButton: React.FC<BrickConfigureButtonProps> = ({
  onConfigure,
}: BrickConfigureButtonProps) => {
  const { formatMessage } = useI18n();

  const { props: tooltipProps, renderTooltip } = useTooltip({
    content: formatMessage(messages.configureButton),
  });

  return (
    <div {...tooltipProps}>
      <Button
        onClick={onConfigure}
        Icon={BrickSettingsIcon}
        size={ButtonSize.XSmall}
        variant={ButtonVariant.Secondary}
      >
        {formatMessage(messages.configureButton)}
      </Button>
      {renderTooltip()}
    </div>
  );
};
