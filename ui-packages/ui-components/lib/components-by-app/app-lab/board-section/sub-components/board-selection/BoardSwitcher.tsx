import {
  Checkmark,
  UsbPort,
  Wifi,
} from '@cloud-editor-mono/images/assets/icons';
import { ReactElement } from 'react';

import { useI18n } from '../../../../../i18n/useI18n';
import { Menu, MenuItem, MenuTrigger } from '../../../essential/menu';
import { Board } from '../../../setup';
import styles from './board-selection.module.scss';
import { messages } from './messages';

// Shared board-list menu: the footer's BoardSelection and the sidebar's
// BoardItem both open this exact menu; only the trigger button differs
export interface BoardSwitcherProps {
  boards: Board[];
  selectedBoard: Board | undefined;
  selectBoard: (board: Board) => void | Promise<void>;
  isOpen?: boolean;
  onOpenChange?: (isOpen: boolean) => void;
  children: ReactElement;
}

export const BoardSwitcher = ({
  boards,
  selectedBoard,
  selectBoard,
  isOpen,
  onOpenChange,
  children,
}: BoardSwitcherProps): ReactElement => {
  const { formatMessage } = useI18n();

  const boardIcon = (board: Board): typeof Checkmark => {
    if (board.serial === selectedBoard?.serial) return Checkmark;
    return board.connectionType === 'Network' ? Wifi : UsbPort;
  };

  return (
    <MenuTrigger isOpen={isOpen} onOpenChange={onOpenChange}>
      {children}
      <Menu
        size="small"
        className={styles['board-menu']}
        selectionMode="single"
        selectedKeys={selectedBoard ? [selectedBoard.serial] : []}
        disabledKeys={boards.length ? undefined : ['no-boards']}
        onAction={(key): void => {
          const board = boards.find((board) => board.serial === key);
          if (board && board.serial !== selectedBoard?.serial) {
            selectBoard(board);
          }
        }}
      >
        {boards.length ? (
          boards.map((board) => (
            <MenuItem
              key={board.serial}
              id={board.serial}
              icon={boardIcon(board)}
              selectionIndicator="none"
              textValue={board.name}
              trailing={
                <span className={styles['board-type']} title={board.type}>
                  {board.type}
                </span>
              }
            >
              <span className={styles['board-name']} title={board.name}>
                {board.name}
              </span>
            </MenuItem>
          ))
        ) : (
          <MenuItem id="no-boards">
            {formatMessage(messages.switchBoardDropdownMenuItemNoBoards)}
          </MenuItem>
        )}
      </Menu>
    </MenuTrigger>
  );
};
