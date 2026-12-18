import {
  ArduinoLoop,
  Bricks as BricksIcon,
} from '@cloud-editor-mono/images/assets/icons';
import {
  isBuiltinBrick,
  isLocalBrick,
} from '@cloud-editor-mono/infrastructure';
import clsx from 'clsx';
import { forwardRef, KeyboardEvent } from 'react';

import { useI18n } from '../../../../../i18n/useI18n';
import { Skeleton } from '../../../../../skeleton';
import { XXSmall, XXXSmall } from '../../../../../typography';
import { AiBadge } from '../../../ai-badge';
import BrickIcon from '../../../brick-icon/BrickIcon';
import { getBrickDragProps } from '../../../brick-item/brickDrag';
import styles from './brick-list-item.module.scss';
import { BricksListItemProps } from './BrickListItem.type';
import { messages } from './messages';

export const BrickListItem = forwardRef<HTMLButtonElement, BricksListItemProps>(
  (props: BricksListItemProps, ref) => {
    const {
      brick,
      selectedBrick,
      expanded = true,
      onClick,
      onDoubleClick,
      onDragStart,
      onDragEnd,
      classes,
      size = 'medium',
      variant = 'default',
      appearance = 'card',
      showAiBadge = true,
      showAuthorIcon = false,
    } = props;
    const { formatMessage } = useI18n();
    const showArduinoIcon =
      showAuthorIcon && isBuiltinBrick(brick) && brick?.author === 'Arduino';
    const isCustomBrick = isLocalBrick(brick);
    const showAuthor = isCustomBrick || !!brick?.author;

    // Enter opens the Brick as with a double-click. Cancelling the key stops
    // the button's own click, which would open a preview tab.
    const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>): void => {
      if (e.key !== 'Enter' || !brick || !onDoubleClick) {
        return;
      }
      e.preventDefault();
      onDoubleClick(brick);
    };

    return (
      <button
        ref={ref}
        type="button"
        {...getBrickDragProps(brick, onDragStart, onDragEnd)}
        className={clsx(
          styles['brick-item'],
          styles[appearance],
          classes?.item,
          {
            [styles['selected']]:
              selectedBrick && selectedBrick.id === brick?.id,
            [classes?.itemSelected ?? '']:
              selectedBrick && selectedBrick.id === brick?.id,
          },
        )}
        onClick={(): void => brick && onClick?.(brick)}
        onDoubleClick={(): void => brick && onDoubleClick?.(brick)}
        onKeyDown={handleKeyDown}
      >
        {variant === 'skeleton' ? (
          <div className={styles['brick-item-icon']}>
            <BricksIcon
              className={clsx({
                [styles['brick-item-icon-skeleton']]: variant === 'skeleton',
              })}
            />
          </div>
        ) : (
          <BrickIcon category={brick?.category} size={size} />
        )}
        <div className={clsx(styles['brick-item-text'], classes?.itemText)}>
          {variant === 'default' ? (
            <div className={styles['title-container']}>
              <XXSmall
                semibold
                className={clsx(styles['title'], classes?.itemTitle)}
              >
                {brick?.name}
              </XXSmall>
              {showAiBadge && brick?.require_model ? <AiBadge /> : null}
            </div>
          ) : (
            <div className={styles['title-skeleton']}>
              <Skeleton variant="rect" count={1} />
            </div>
          )}
          {expanded && (
            <>
              {variant === 'default' ? (
                <>
                  <XXSmall
                    className={clsx(
                      styles['description'],
                      classes?.itemDescription,
                    )}
                  >
                    {brick?.description}
                  </XXSmall>
                  {showAuthor ? (
                    <XXXSmall className={styles['meta']}>
                      {showArduinoIcon && <ArduinoLoop aria-hidden="true" />}
                      {isCustomBrick
                        ? formatMessage(messages.authorYou)
                        : formatMessage(messages.author, {
                            author: brick?.author,
                          })}
                    </XXXSmall>
                  ) : null}
                </>
              ) : (
                <div className={styles['description-skeleton']}>
                  <Skeleton variant="rect" count={1} />
                </div>
              )}
            </>
          )}
        </div>
      </button>
    );
  },
);

BrickListItem.displayName = 'BrickListItem';
