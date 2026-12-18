import {
  AppRelease,
  Bin,
  Download,
  Duplicate,
  InfoIconOutline,
  MediaRecord,
  Pencil,
} from '@cloud-editor-mono/images/assets/icons';
import { canRenameApp } from '@cloud-editor-mono/infrastructure';
import clsx from 'clsx';
import React from 'react';

import { useI18n } from '../../../i18n/useI18n';
import { Skeleton } from '../../../skeleton';
import { getBackgroundIcon } from '../../../utils';
import {
  appReleaseMessages,
  CreateReleaseDisabledItem,
  ReleaseBadge,
} from '../app-release';
import { AppAction } from '../app-title/AppTitle.type';
import { EmojiPreview } from '../emoji-picker/sub-components/EmojiPreview';
import { ButtonSize, ButtonVariant } from '../essential/button';
import {
  ContextMenuArea,
  Menu,
  MenuButton,
  MenuItem,
  MenuSection,
  MenuSeparator,
  MenuTrigger,
} from '../essential/menu';
import {
  RUN_AT_STARTUP_KEY,
  RunAtStartupSection,
} from '../run-at-startup/RunAtStartupSection';
import styles from './app-item.module.scss';
import { AppItemProps } from './AppItem.type';
import { appItemMessages } from './messages';

const DEFAULT_ICON = '⚪'; // Default icon if none is provided

const AppItem: React.FC<AppItemProps> = (props: AppItemProps) => {
  const {
    id,
    icon,
    name,
    description,
    isDefault = false,
    status,
    example,
    variant = 'default',
    onRename,
    onDuplicate,
    onExport,
    onCreateRelease,
    createReleaseDisabledReason,
    onReleaseInfo,
    releaseBadge,
    onSetAsDefault,
    onDelete,
    onOpen,
    isAnimating,
  } = props;

  const { formatMessage } = useI18n();

  const canRename = canRenameApp(
    id && name && status
      ? { id, name, icon, description, status, example, default: isDefault }
      : undefined,
    status,
  );

  const actions: Record<string, (() => void) | undefined> = {
    [AppAction.ReleaseInfo]: onReleaseInfo,
    [AppAction.Rename]: canRename ? onRename : undefined,
    [AppAction.Duplicate]: onDuplicate,
    [AppAction.CreateRelease]: onCreateRelease,
    [AppAction.Export]: onExport,
    [RUN_AT_STARTUP_KEY]: onSetAsDefault,
    [AppAction.Delete]: example ? undefined : onDelete,
  };
  const hasActions = Object.values(actions).some(Boolean);
  const isInteractive = Boolean(onOpen || hasActions);
  const hasMainActions = [
    AppAction.ReleaseInfo,
    AppAction.Rename,
    AppAction.Duplicate,
    AppAction.CreateRelease,
    AppAction.Export,
  ].some((key) => actions[key]);
  const hasRunAtStartup = Boolean(actions[RUN_AT_STARTUP_KEY]);

  const actionsMenu = (
    <Menu
      size="small"
      disabledKeys={
        createReleaseDisabledReason ? [AppAction.CreateRelease] : undefined
      }
      onAction={(key): void => actions[String(key)]?.()}
    >
      {hasMainActions && (
        <MenuSection>
          {actions[AppAction.ReleaseInfo] && (
            <MenuItem id={AppAction.ReleaseInfo} icon={InfoIconOutline}>
              {formatMessage(appReleaseMessages.actionReleaseInfo)}
            </MenuItem>
          )}
          {actions[AppAction.Rename] && (
            <MenuItem id={AppAction.Rename} icon={Pencil}>
              {formatMessage(appItemMessages.actionRename)}
            </MenuItem>
          )}
          {actions[AppAction.Duplicate] && (
            <MenuItem id={AppAction.Duplicate} icon={Duplicate}>
              {formatMessage(appItemMessages.actionDuplicate)}
            </MenuItem>
          )}
          {actions[AppAction.CreateRelease] && (
            <MenuItem
              id={AppAction.CreateRelease}
              icon={AppRelease}
              textValue={formatMessage(appReleaseMessages.actionCreateRelease)}
            >
              {createReleaseDisabledReason ? (
                <CreateReleaseDisabledItem
                  reason={createReleaseDisabledReason}
                />
              ) : (
                formatMessage(appReleaseMessages.actionCreateRelease)
              )}
            </MenuItem>
          )}
          {actions[AppAction.Export] && (
            <MenuItem id={AppAction.Export} icon={Download}>
              {formatMessage(appItemMessages.actionExport)}
            </MenuItem>
          )}
        </MenuSection>
      )}
      {hasRunAtStartup && hasMainActions && <MenuSeparator />}
      {hasRunAtStartup && <RunAtStartupSection isSelected={isDefault} />}
      {actions[AppAction.Delete] && (hasMainActions || hasRunAtStartup) && (
        <MenuSeparator />
      )}
      {actions[AppAction.Delete] && (
        <MenuSection>
          <MenuItem id={AppAction.Delete} icon={Bin} isDestructive>
            {formatMessage(appItemMessages.actionDelete)}
          </MenuItem>
        </MenuSection>
      )}
    </Menu>
  );

  const cardContent = (
    <>
      {/* Header */}
      <div className={styles['header']}>
        <div
          className={styles['header-bg']}
          style={{
            backgroundImage: getBackgroundIcon(icon || DEFAULT_ICON),
          }}
        ></div>

        {isDefault && (
          <span className={styles['header-default']}>
            {formatMessage(appItemMessages.appDefault)}
          </span>
        )}

        <span
          className={clsx({
            [styles['header-icon-skeleton']]: variant === 'skeleton' || !icon,
            [styles['header-icon']]: variant === 'default',
          })}
        >
          <EmojiPreview size={32} value={icon || DEFAULT_ICON} />
        </span>
      </div>

      {/* Content */}
      {variant === 'default' && (
        <div className={styles['content']}>
          <div className={styles['content-title']}>
            <div className={styles['title']}>{name}</div>
            {status === 'running' && (
              <div className={styles['running']}>
                <MediaRecord aria-hidden="true" />
                {formatMessage(appItemMessages.appRunning)}
              </div>
            )}
            {hasActions && !isAnimating && (
              <MenuTrigger placement="bottom end">
                <MenuButton
                  label={formatMessage(appItemMessages.actionsLabel)}
                  size={ButtonSize.XXSmall}
                  variant={ButtonVariant.Primary}
                  hideTooltip
                  classes={{
                    container: styles['actions'],
                    button: styles['actions-button'],
                  }}
                />
                {actionsMenu}
              </MenuTrigger>
            )}
          </div>
          <div className={styles['content-description']}>{description}</div>
          {releaseBadge ? (
            <div className={styles['release']}>
              <ReleaseBadge label={releaseBadge.label} />
              {releaseBadge.createdAt ? (
                <span className={styles['release-date']}>
                  {releaseBadge.createdAt}
                </span>
              ) : null}
            </div>
          ) : null}
        </div>
      )}
      {variant === 'skeleton' && (
        <div className={styles['content']}>
          <div className={styles['content-title-skeleton']}>
            <Skeleton variant="rounded" count={1} />
          </div>
          <div className={styles['content-description-skeleton']}>
            <Skeleton variant="rounded" count={3} />
          </div>
        </div>
      )}
    </>
  );

  if (!isInteractive) {
    return <div className={styles['container']}>{cardContent}</div>;
  }

  const card = (
    <ContextMenuArea
      role="button"
      tabIndex={0}
      className={styles['container']}
      onPress={(e): void => {
        if (!e.ctrlKey) onOpen?.();
      }}
    >
      {cardContent}
    </ContextMenuArea>
  );

  if (!hasActions) return card;

  return (
    <MenuTrigger trigger="contextMenu">
      {card}
      {actionsMenu}
    </MenuTrigger>
  );
};

export default AppItem;
