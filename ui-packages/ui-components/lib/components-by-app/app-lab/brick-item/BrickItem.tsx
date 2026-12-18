import { Bin, Pencil } from '@cloud-editor-mono/images/assets/icons';
import { isLocalBrick } from '@cloud-editor-mono/infrastructure';
import clsx from 'clsx';

import { useI18n } from '../../shared';
import BrickIcon from '../brick-icon/BrickIcon';
import {
  ContextMenuArea,
  Menu,
  MenuItem,
  MenuTrigger,
} from '../essential/menu';
import { useTooltip } from '../essential/tooltip';
import styles from './brick-item.module.scss';
import { getBrickDragProps } from './brickDrag';
import { BrickItemProps } from './BrickItem.type';
import { messages } from './messages';

const BrickItem: React.FC<BrickItemProps> = (props: BrickItemProps) => {
  const {
    brick,
    version,
    versionWarning,
    selected,
    onClick,
    onDoubleClick,
    onDelete,
    onRename,
    onDragStart,
    onDragEnd,
  } = props;
  const missingConfig = brick.status === 'not_found';
  const versionNotInstalled = !missingConfig && !!versionWarning;

  const { formatMessage } = useI18n();

  const { props: tooltipProps, renderTooltip } = useTooltip({
    content: versionNotInstalled
      ? versionWarning
      : formatMessage(messages.missingConfigTooltip),
  });

  const Row = onDelete ? ContextMenuArea : 'div';
  const isCustomBrick = isLocalBrick(brick);
  const suffix = isCustomBrick
    ? formatMessage(messages.customBrickSuffix)
    : version;

  const row = (
    <Row
      role="button"
      tabIndex={0}
      {...getBrickDragProps(brick, onDragStart, onDragEnd)}
      className={clsx(styles['brick-item'], {
        [styles['brick-item-selected']]: selected,
        [styles['missing-config']]: missingConfig,
        [styles['version-not-installed']]: versionNotInstalled,
      })}
      onClick={onClick}
      onDoubleClick={onDoubleClick}
      onFocus={(e): void => e.stopPropagation()}
      onKeyDown={(e): void => {
        if (e.key === 'Enter') {
          onDoubleClick?.();
        }
      }}
    >
      <BrickIcon category={brick.category} size="xsmall" />
      <span className={styles['brick-item-label']}>
        <span {...tooltipProps} className={styles['brick-item-name']}>
          {brick.name}
        </span>
        {suffix ? (
          <>
            {/* Keeps a space in the accessible name; flex does not render it. */}{' '}
            <span className={styles['brick-item-suffix']}>{suffix}</span>
          </>
        ) : null}
      </span>
      {missingConfig || versionNotInstalled
        ? renderTooltip(styles['brick-item-tooltip'])
        : null}
    </Row>
  );

  if (!onDelete) return row;

  const removeLabel = formatMessage(
    isCustomBrick ? messages.deleteCustomBrickLabel : messages.removeBrickLabel,
  );

  return (
    <MenuTrigger trigger="contextMenu">
      {row}
      <Menu size="small">
        {onRename && (
          <MenuItem id="rename" icon={Pencil} onAction={onRename}>
            {formatMessage(messages.renameBrickLabel)}
          </MenuItem>
        )}
        <MenuItem id="remove" icon={Bin} isDestructive onAction={onDelete}>
          {removeLabel}
        </MenuItem>
      </Menu>
    </MenuTrigger>
  );
};

export default BrickItem;
