import { CaretDown } from '@cloud-editor-mono/images/assets/icons';
import clsx from 'clsx';

import { LinuxCredentialsDialog } from '../../../../../dialogs';
import { useI18n } from '../../../../../i18n/useI18n';
import {
  ButtonAppearance,
  ButtonSize,
  ButtonVariant,
} from '../../../essential/button';
import { MenuButton } from '../../../essential/menu';
import { useTooltip } from '../../../essential/tooltip';
import styles from './board-selection.module.scss';
import { BoardSelectionProps } from './BoardSelection.type';
import { BoardSwitcher } from './BoardSwitcher';
import { messages } from './messages';

const BoardSelection: React.FC<BoardSelectionProps> = ({
  boardItem,
  boards,
  selectedBoard,
  isBoard,
  selectBoard,
  linuxCredentialsDialog,
}: BoardSelectionProps) => {
  const { label, state = 'inactive', icon } = boardItem ?? {};

  const { formatMessage } = useI18n();

  const { props: tooltipPropsLabel, renderTooltip: renderTooltipLabel } =
    useTooltip({
      content: label,
      direction: 'up',
    });

  return (
    <div className={clsx(styles['container'], styles[state])}>
      <div className={styles['selected-board']}>
        {/* icon */}
        {icon ? icon : null}
        {/* label */}
        <span
          className={clsx(styles['label'], styles['tooltip-container'])}
          {...tooltipPropsLabel}
        >
          {label ? label : formatMessage(messages.notConnected)}
          {renderTooltipLabel()}
        </span>
      </div>

      {/* switch board dropdown */}
      {!isBoard && (
        <BoardSwitcher
          boards={boards}
          selectedBoard={selectedBoard}
          selectBoard={selectBoard}
        >
          <MenuButton
            Icon={CaretDown}
            label={formatMessage(messages.switchBoardDropdownButton)}
            size={ButtonSize.XSmall}
            variant={ButtonVariant.Secondary}
            appearance={ButtonAppearance.LowContrast}
            classes={{ button: styles['switch-button'] }}
          />
        </BoardSwitcher>
      )}
      {linuxCredentialsDialog && (
        <LinuxCredentialsDialog logic={linuxCredentialsDialog} />
      )}
    </div>
  );
};

export default BoardSelection;
