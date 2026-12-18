import {
  AppRelease,
  Bin,
  CaretDown,
  Download,
  Duplicate,
  InfoIconOutline,
  Pencil,
  ShareSketchIcon,
} from '@cloud-editor-mono/images/assets/icons';
import { canRenameApp } from '@cloud-editor-mono/infrastructure';
import clsx from 'clsx';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';

import { useIsTruncated } from '../../../common/hooks/useIsTruncated';
import {
  CreateAppDialog,
  DeleteAppDialog,
  ExportAppDialog,
  PublishAppDialog,
  ReleaseInfoDialog,
} from '../../../dialogs';
import { Input, InputStyle } from '../../../essential/input';
import { useI18n } from '../../../i18n/useI18n';
import { XSmall } from '../../../typography';
import { appItemMessages } from '../app-item/messages';
import {
  appReleaseMessages,
  CreateReleaseDisabledItem,
  ReleaseBadge,
} from '../app-release';
import { EmojiPicker } from '../emoji-picker';
import { Badge, BadgeStyle, BadgeVariant } from '../essential/badge';
import {
  Menu,
  MenuButton,
  MenuItem,
  MenuSection,
  MenuSeparator,
  MenuTrigger,
} from '../essential/menu';
import { useTooltip } from '../essential/tooltip';
import {
  RUN_AT_STARTUP_KEY,
  RunAtStartupSection,
} from '../run-at-startup/RunAtStartupSection';
import styles from './app-title.module.scss';
import { AppAction, AppNameError, AppTitleLogic } from './AppTitle.type';
import { DefaultAppHint } from './DefaultAppHint';
import { appTitleMessages } from './messages';

interface AppTitleProps {
  appTitleLogic: AppTitleLogic;
}

const horizontalChromeWidth = (el: HTMLElement | null): number => {
  if (!el) {
    return 0;
  }
  const style = getComputedStyle(el);
  return (
    el.offsetWidth -
    el.clientWidth +
    parseFloat(style.paddingLeft) +
    parseFloat(style.paddingRight)
  );
};

const AppTitle: React.FC<AppTitleProps> = (props: AppTitleProps) => {
  const { appTitleLogic } = props;

  const inputRef = useRef<HTMLDivElement>(null);
  const [inputWidth, setInputWidth] = useState(0);
  const {
    app,
    appStatus,
    createReleaseDisabledReason,
    deleteAppDialogLogic,
    exportAppDialogLogic,
    publishAppDialogLogic,
    releaseInfoDialogLogic,
    createAppDialogLogic,
    name,
    editing,
    nameError,
    defaultApp,
    openApp,
    setAsDefaultApp,
    onAppNameChange,
    onAppAction,
    onResetAppName,
    onRenameApp,
    onUpdateAppIcon,
  } = appTitleLogic();
  const { ref: truncatedRef, isTruncated } =
    useIsTruncated<HTMLDivElement>(name);
  const { formatMessage } = useI18n();

  const isRelease = app?.release === true;
  const isDefault = defaultApp?.id === app?.id;
  const canRenameAppTitle = !isRelease && canRenameApp(app, appStatus);

  const { props: tooltipProps, renderTooltip } = useTooltip({
    content: name,
    direction: 'down',
    tooltipType: 'title',
  });

  const measureWidth = useCallback((): void => {
    const width = truncatedRef.current?.getBoundingClientRect().width ?? 0;
    setInputWidth(
      Math.min(Math.ceil(width) + 4, window.innerWidth < 1024 ? 100 : 200) +
        horizontalChromeWidth(inputRef.current),
    );
  }, [truncatedRef]);

  useLayoutEffect(() => {
    measureWidth();

    const raf = requestAnimationFrame(() => measureWidth());
    return () => cancelAnimationFrame(raf);
  }, [measureWidth, name, editing]);

  useEffect(() => {
    const el = truncatedRef.current;
    if (!el) return;

    let ro: ResizeObserver | undefined;
    try {
      ro = new ResizeObserver(() => measureWidth());
      ro.observe(el);
    } catch (e) {
      ro = undefined;
    }

    return () => {
      if (ro && el) {
        ro.unobserve(el);
        ro.disconnect();
        ro = undefined;
      }
    };
  }, [measureWidth]);

  return (
    <div
      className={clsx(styles['app-title'], {
        [styles['active']]: editing,
        [styles['example']]: app?.example,
      })}
    >
      <DeleteAppDialog logic={deleteAppDialogLogic} />
      <ExportAppDialog logic={exportAppDialogLogic} />
      <PublishAppDialog logic={publishAppDialogLogic} />
      <ReleaseInfoDialog logic={releaseInfoDialogLogic} />
      <CreateAppDialog logic={createAppDialogLogic} />
      <div className={styles['app-icon']}>
        {app?.example || isRelease ? (
          app?.icon
        ) : (
          <EmojiPicker value={app?.icon} onChange={onUpdateAppIcon} />
        )}
      </div>
      <div className={styles['app-name']}>
        <div
          className={clsx(styles['app-name-text-container'], {
            [styles['hidden']]: editing,
          })}
          {...(canRenameAppTitle && {
            onClick: (): void => onAppAction(AppAction.Rename),
            onKeyUp: (): void => onAppAction(AppAction.Rename),
          })}
        >
          <div {...tooltipProps}>
            <XSmall ref={truncatedRef} className={styles['app-name-text']}>
              {name}
            </XSmall>
            {isTruncated && renderTooltip()}
          </div>
        </div>
        {editing && (
          <Input
            ref={inputRef}
            inputStyle={InputStyle.AppLab}
            outlined
            autoFocus
            type="text"
            value={name}
            blurOnEnter={false}
            error={
              nameError
                ? new Error(
                    formatMessage(
                      nameError === AppNameError.Invalid
                        ? appTitleMessages.appNameInvalid
                        : appTitleMessages.appNameInUse,
                    ),
                  )
                : undefined
            }
            onChange={onAppNameChange}
            onBlur={onResetAppName}
            onEnter={onRenameApp}
            onKeyDown={(e): void => {
              if (e.key === 'Escape') {
                onResetAppName();
              }
            }}
            inputSize="small"
            classes={{
              input: styles['app-name-input'],
              inputError: styles['error-message'],
            }}
            style={{
              width: inputWidth,
            }}
            styles={{
              inputError: {
                left: inputRef.current?.getBoundingClientRect().left,
              },
            }}
          />
        )}
      </div>
      {isRelease ? (
        <div className={styles['app-release']}>
          <ReleaseBadge label={app?.release_label} />
        </div>
      ) : null}
      {!app?.example && (
        <MenuTrigger
          footer={
            <DefaultAppHint
              defaultApp={isDefault ? undefined : defaultApp}
              openApp={openApp}
            />
          }
        >
          <MenuButton
            Icon={CaretDown}
            label={formatMessage(appItemMessages.actionsLabel)}
            classes={{
              container: styles['app-actions'],
              button: styles['app-actions-button'],
            }}
          />
          <Menu
            size="small"
            disabledKeys={
              createReleaseDisabledReason
                ? [AppAction.CreateRelease]
                : undefined
            }
            onAction={(key): void => {
              if (key === RUN_AT_STARTUP_KEY) {
                void setAsDefaultApp?.(!isDefault);
              } else {
                onAppAction(key as AppAction);
              }
            }}
          >
            <MenuSection>
              {isRelease && (
                <MenuItem id={AppAction.ReleaseInfo} icon={InfoIconOutline}>
                  {formatMessage(appReleaseMessages.actionReleaseInfo)}
                </MenuItem>
              )}
              {canRenameAppTitle && (
                <MenuItem id={AppAction.Rename} icon={Pencil}>
                  {formatMessage(appTitleMessages.actionRename)}
                </MenuItem>
              )}
              <MenuItem id={AppAction.Duplicate} icon={Duplicate}>
                {formatMessage(appTitleMessages.actionDuplicate)}
              </MenuItem>
              {!isRelease && (
                <MenuItem id={AppAction.Publish} icon={ShareSketchIcon}>
                  {formatMessage(appTitleMessages.actionPublish)}
                </MenuItem>
              )}
              {!isRelease && (
                <MenuItem
                  id={AppAction.CreateRelease}
                  icon={AppRelease}
                  textValue={formatMessage(
                    appReleaseMessages.actionCreateRelease,
                  )}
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
              {!isRelease && (
                <MenuItem id={AppAction.Export} icon={Download}>
                  {formatMessage(appTitleMessages.actionExport)}
                </MenuItem>
              )}
              <MenuItem id={AppAction.Delete} icon={Bin} isDestructive>
                {formatMessage(appTitleMessages.actionDelete)}
              </MenuItem>
            </MenuSection>
            <MenuSeparator />
            <RunAtStartupSection isSelected={isDefault} />
          </Menu>
        </MenuTrigger>
      )}
      {app?.default && (
        <Badge
          style={BadgeStyle.Light}
          variant={BadgeVariant.Neutral}
          classes={{ container: styles['default-badge'] }}
        >
          {formatMessage(appTitleMessages.appDefault)}
        </Badge>
      )}
    </div>
  );
};

export default AppTitle;
