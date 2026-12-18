import { Bin, Library } from '@cloud-editor-mono/images/assets/icons';

import { useI18n } from '../../shared';
import {
  ContextMenuArea,
  Menu,
  MenuItem,
  MenuTrigger,
} from '../essential/menu';
import styles from './library-item.module.scss';
import { messages } from './messages';

export interface LibraryItemProps {
  name: string;
  version: string;
  onDelete?: () => void;
}

const LibraryItem: React.FC<LibraryItemProps> = (props: LibraryItemProps) => {
  const { name, version, onDelete } = props;
  const { formatMessage } = useI18n();

  const Row = onDelete ? ContextMenuArea : 'div';

  const row = (
    <Row
      role="button"
      tabIndex={0}
      className={styles['library-item']}
      onFocus={(e): void => e.stopPropagation()}
    >
      <Library className={styles['library-item-icon']} />
      <div className={styles['library-item-text']}>
        <span>{name}</span>
        &nbsp;
        <span className={styles['library-item-text-version']}>{version}</span>
      </div>
    </Row>
  );

  if (!onDelete) return row;

  return (
    <MenuTrigger trigger="contextMenu">
      {row}
      <Menu size="small">
        <MenuItem id="remove" icon={Bin} isDestructive onAction={onDelete}>
          {formatMessage(messages.removeLibraryLabel)}
        </MenuItem>
      </Menu>
    </MenuTrigger>
  );
};

export default LibraryItem;
