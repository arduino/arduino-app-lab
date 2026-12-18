import {
  AppLabToggleOff,
  AppLabToggleOn,
  Power,
} from '@cloud-editor-mono/images/assets/icons';
import { ReactElement } from 'react';

import { useI18n } from '../../../i18n/useI18n';
import { MenuItem, MenuSection } from '../essential/menu';
import { messages } from './messages';

export const RUN_AT_STARTUP_KEY = 'run-at-startup';

type RunAtStartupSectionProps = {
  isSelected: boolean;
};

export const RunAtStartupSection = ({
  isSelected,
}: RunAtStartupSectionProps): ReactElement => {
  const { formatMessage } = useI18n();

  return (
    <MenuSection
      selectionMode="multiple"
      selectedKeys={isSelected ? [RUN_AT_STARTUP_KEY] : []}
    >
      <MenuItem
        id={RUN_AT_STARTUP_KEY}
        icon={Power}
        shouldCloseOnSelect={false}
        selectionIndicator="none"
        trailing={
          isSelected ? (
            <AppLabToggleOn aria-hidden="true" />
          ) : (
            <AppLabToggleOff aria-hidden="true" />
          )
        }
      >
        {formatMessage(messages.runAtStartup)}
      </MenuItem>
    </MenuSection>
  );
};
