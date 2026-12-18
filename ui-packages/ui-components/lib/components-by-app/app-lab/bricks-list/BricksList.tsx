import { BrickListItem as BrickListItemType } from '@cloud-editor-mono/infrastructure';
import clsx from 'clsx';
import {
  KeyboardEventHandler,
  MutableRefObject,
  ReactElement,
  ReactNode,
  RefCallback,
  useCallback,
  useEffect,
  useRef,
} from 'react';

import styles from './bricks-list.module.scss';
import { BrickListItem } from './sub-components/brick-list-item/BrickListItem';
import { BricksListItemProps } from './sub-components/brick-list-item/BrickListItem.type';

interface BricksListProps
  extends Omit<BricksListItemProps, 'brick' | 'classes' | 'size'> {
  bricks: BrickListItemType[];
  brickSize?: BricksListItemProps['size'];
  classes?: BricksListItemProps['classes'] & {
    container?: string;
  };
  // Shown in place of the items when `bricks` is empty. The container stays
  // mounted, so its focus-on-mount does not run again when results return.
  empty?: ReactNode;
  autoFocus?: boolean;
  renderActions?: (brick: BrickListItemType) => ReactNode;
  renderStatus?: (brick: BrickListItemType) => ReactNode;
}

const BricksList: React.FC<BricksListProps> = (props: BricksListProps) => {
  const {
    bricks,
    brickSize,
    classes,
    empty,
    autoFocus = true,
    renderActions,
    renderStatus,
    ...itemProps
  } = props;
  const { selectedBrick, onClick, appearance = 'card' } = itemProps;
  const showEmpty = bricks.length === 0 && empty !== undefined;
  const listRole = renderActions ? 'list' : 'listbox';
  const containerRole = showEmpty ? undefined : listRole;
  const containerRef = useRef<HTMLDivElement>(null);
  const { itemRefs, handleKeyDown } = useBricksKeyboardNavigation({
    bricks,
    selectedBrick,
    onClick,
  });

  useEffect(() => {
    if (autoFocus) {
      containerRef.current?.focus();
    }
  }, [autoFocus]);

  return (
    <div
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role={containerRole}
      ref={containerRef}
      className={clsx(
        styles['container'],
        styles[appearance],
        classes?.container,
      )}
    >
      {showEmpty && empty}
      {bricks.map((brick, index) => (
        <BricksListRow
          {...itemProps}
          key={brick.id}
          brick={brick}
          size={brickSize}
          classes={classes}
          renderActions={renderActions}
          renderStatus={renderStatus}
          itemRef={(element): void => {
            itemRefs.current[index] = element;
          }}
        />
      ))}
    </div>
  );
};

interface BricksListRowProps extends BricksListItemProps {
  brick: BrickListItemType;
  itemRef: RefCallback<HTMLButtonElement>;
  renderActions?: BricksListProps['renderActions'];
  renderStatus?: BricksListProps['renderStatus'];
}

function BricksListRow({
  brick,
  itemRef,
  renderActions,
  renderStatus,
  selectedBrick,
  ...itemProps
}: BricksListRowProps): ReactElement {
  const item = (
    <BrickListItem
      {...itemProps}
      brick={brick}
      selectedBrick={selectedBrick}
      ref={itemRef}
    />
  );
  if (!renderActions) {
    return item;
  }
  const isSelected = selectedBrick?.id === brick.id;

  return (
    <div
      role="listitem"
      className={clsx(styles['action-row'], isSelected && styles['selected'])}
    >
      {item}
      <BricksListRowActions
        brick={brick}
        renderActions={renderActions}
        renderStatus={renderStatus}
      />
    </div>
  );
}

interface BricksListRowActionsProps {
  brick: BrickListItemType;
  renderActions: NonNullable<BricksListProps['renderActions']>;
  renderStatus?: BricksListProps['renderStatus'];
}

function BricksListRowActions({
  brick,
  renderActions,
  renderStatus,
}: BricksListRowActionsProps): ReactElement {
  return (
    <>
      {renderStatus && (
        <div className={styles['row-status']}>{renderStatus(brick)}</div>
      )}
      <div className={styles['row-actions']}>{renderActions(brick)}</div>
    </>
  );
}

type UseBricksKeyboardNavigationParams = Pick<
  BricksListProps,
  'bricks' | 'selectedBrick' | 'onClick'
>;

function useBricksKeyboardNavigation({
  bricks,
  selectedBrick,
  onClick,
}: UseBricksKeyboardNavigationParams): {
  itemRefs: MutableRefObject<(HTMLButtonElement | null)[]>;
  handleKeyDown: KeyboardEventHandler<HTMLDivElement>;
} {
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const handleKeyDown = useCallback<KeyboardEventHandler<HTMLDivElement>>(
    (event) => {
      if (!selectedBrick || bricks.length === 0) {
        return;
      }
      const currentIndex = bricks.findIndex(
        (brick) => brick.id === selectedBrick.id,
      );
      const nextIndex = getNextBrickIndex(
        event.key,
        currentIndex,
        bricks.length,
      );
      if (nextIndex === undefined) {
        return;
      }

      const nextBrick = bricks[nextIndex];
      const nextElement = itemRefs.current[nextIndex];
      if (nextBrick.id === selectedBrick.id || !nextElement) {
        return;
      }

      nextElement.focus();
      nextElement.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      onClick?.(nextBrick);
    },
    [bricks, selectedBrick, onClick],
  );

  return { itemRefs, handleKeyDown };
}

function getNextBrickIndex(
  key: string,
  currentIndex: number,
  brickCount: number,
): number | undefined {
  switch (key) {
    case 'ArrowDown':
      return Math.min(currentIndex + 1, brickCount - 1);
    case 'ArrowUp':
      return Math.max(currentIndex - 1, 0);
    default:
      return undefined;
  }
}

export default BricksList;
