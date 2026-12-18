import { ReactElement } from 'react';

import { useI18n } from '../../../../i18n/useI18n';
import { AppActionsMenu } from '../../app-actions-menu';
import { messages } from '../messages';

export interface AppsAddButtonProps {
  onCreateApp: () => void;
  onImportApp: () => void;
}

// The Apps "+" in the nav sidebar: opens the shared create/import app menu.
export const AppsAddButton = ({
  onCreateApp,
  onImportApp,
}: AppsAddButtonProps): ReactElement => {
  const { formatMessage } = useI18n();

  return (
    <AppActionsMenu
      onCreateApp={onCreateApp}
      onImportApp={onImportApp}
      label={formatMessage(messages.createAppTooltip)}
    />
  );
};
