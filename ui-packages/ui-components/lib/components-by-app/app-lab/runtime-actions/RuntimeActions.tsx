import {
  Play,
  Reload,
  Spinner,
  StatusError,
  StatusSuccess,
  Stop,
} from '@cloud-editor-mono/images/assets/icons';
import {
  Action,
  ActionStatus,
  Button,
  ButtonAppearance,
  ButtonSize,
  ButtonVariant,
  RuntimeActionsProps,
  useTooltip,
} from '@cloud-editor-mono/ui-components/lib/components-by-app/app-lab';
import clsx from 'clsx';
import { ReactElement, useEffect, useRef, useState } from 'react';

import { useI18n } from '../../../i18n/useI18n';
import { messages } from './messages';
import styles from './runtime-actions.module.scss';

const RuntimeActions = (props: RuntimeActionsProps): React.ReactElement => {
  const { runtimeActionsLogic, runtimeDisable } = props;

  const {
    appId,
    appName,
    appStatus,
    currentAction,
    currentActionStatus,
    runApp,
    stopApp,
    isBannerEnabled = true,
    showStop = true,
    reload,
  } = runtimeActionsLogic();

  const { formatMessage } = useI18n();

  const { props: tooltipPropsStop, renderTooltip: renderTooltipStop } =
    useTooltip({
      content: 'Stop',
    });

  const { props: tooltipPropsRun, renderTooltip: renderTooltipRun } =
    useTooltip({
      content: 'Run',
    });

  const {
    props: tooltipPropsReload,
    renderTooltip: renderTooltipReload,
    setShowTooltip: setShowTooltipReload,
  } = useTooltip({
    content: formatMessage(messages.reloadTooltip),
  });

  const isReloadShown = appStatus === 'running' && !!reload;
  // The button unmounts during a reload without a mouseleave, so the tooltip would
  // stay open and reappear with the button. The mouseleave handler also clears a show
  // timer still pending from a hover that ended in a click.
  const { onMouseLeave: onMouseLeaveReload } = tooltipPropsReload;
  useEffect(() => {
    if (isReloadShown) return;
    onMouseLeaveReload?.();
    setShowTooltipReload(false);
  }, [isReloadShown, onMouseLeaveReload, setShowTooltipReload]);

  const getStatusBanner = (params: {
    action: Action;
    actionStatus: ActionStatus;
  }): ReactElement => {
    const messageDictionary: Record<ActionStatus, Record<Action, string>> = {
      [ActionStatus.Idle]: {
        run: '',
        stop: '',
        logs: '',
        reload: '',
      },
      [ActionStatus.Pending]: {
        run: 'Running...',
        stop: 'Stopping...',
        logs: '',
        reload: formatMessage(messages.reloading),
      },
      [ActionStatus.Succeeded]: {
        run: formatMessage(messages.done),
        stop: `Stopped ${appName}`,
        logs: `Done ${appName}`,
        reload: formatMessage(messages.done),
      },
      [ActionStatus.Errored]: {
        run: formatMessage(messages.failed),
        stop: formatMessage(messages.failed),
        logs: '',
        reload: formatMessage(messages.failed),
      },
    };

    const iconDictionary: Record<ActionStatus, ReactElement> = {
      [ActionStatus.Idle]: <></>,
      [ActionStatus.Pending]: <Spinner />,
      [ActionStatus.Succeeded]: <StatusSuccess />,
      [ActionStatus.Errored]: <StatusError />,
    };

    const { action, actionStatus } = params;
    const message = messageDictionary[actionStatus]?.[action] || '';
    const icon = iconDictionary[actionStatus] || <></>;

    return (
      <div
        className={clsx(styles['status-message'], styles[actionStatus], {
          [styles['hide-after-3s']]: actionStatus !== ActionStatus.Pending,
        })}
      >
        {icon}
        <span title={message}>{message}</span>
      </div>
    );
  };

  const canAbortRun =
    currentActionStatus === ActionStatus.Pending &&
    currentAction === Action.Run &&
    appStatus === 'stopped';

  const stopShown =
    showStop &&
    (appStatus === 'running' || appStatus === 'starting' || canAbortRun);
  const stopDisabled =
    currentActionStatus === ActionStatus.Pending &&
    currentAction === Action.Stop;

  const BANNER_CLEAN_TIME = 3500; //Animation is on 3s lasting 500ms
  const [showStatusBanner, setShowStatusBanner] = useState<
    | {
        action: Action;
        actionStatus: ActionStatus;
      }
    | undefined
  >();

  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  useEffect(() => {
    clearTimeout(timeoutRef.current || undefined);

    const isRestarting =
      currentAction === Action.Reload &&
      currentActionStatus !== ActionStatus.Errored;

    if (
      !currentAction ||
      !isBannerEnabled ||
      (appStatus === 'stopped' && !isRestarting)
    )
      return setShowStatusBanner(undefined);

    setShowStatusBanner({
      action: currentAction,
      actionStatus: currentActionStatus,
    });

    if (currentActionStatus !== ActionStatus.Pending) {
      timeoutRef.current = setTimeout(() => {
        setShowStatusBanner(undefined);
        timeoutRef.current = null;
      }, BANNER_CLEAN_TIME);
    }

    return () => clearTimeout(timeoutRef.current || undefined);
  }, [appStatus, currentAction, currentActionStatus, isBannerEnabled]);

  return (
    <div className={styles['actions']}>
      {showStatusBanner && getStatusBanner(showStatusBanner)}
      {isReloadShown && reload && (
        <div {...tooltipPropsReload}>
          <Button
            onClick={reload.onReload}
            variant={ButtonVariant.Secondary}
            appearance={ButtonAppearance.LowContrast}
            size={ButtonSize.XSmall}
            disabled={stopDisabled || runtimeDisable}
            Icon={Reload}
            iconPosition="left"
          >
            {formatMessage(messages.reload)}
          </Button>
          {renderTooltipReload()}
        </div>
      )}
      {stopShown ? (
        <div {...tooltipPropsStop}>
          <Button
            onClick={(): void => stopApp(appId, appStatus)}
            variant={ButtonVariant.Secondary}
            appearance={ButtonAppearance.Destructive}
            size={ButtonSize.XSmall}
            disabled={stopDisabled || runtimeDisable}
            Icon={Stop}
            iconPosition="left"
          >
            Stop
          </Button>
          {renderTooltipStop()}
        </div>
      ) : (
        <div {...tooltipPropsRun}>
          <Button
            onClick={(): void => runApp(appId)}
            variant={ButtonVariant.Primary}
            appearance={ButtonAppearance.Action}
            size={ButtonSize.XSmall}
            disabled={
              currentActionStatus === ActionStatus.Pending || runtimeDisable
            }
            Icon={Play}
            iconPosition="left"
          >
            Run
          </Button>
          {renderTooltipRun()}
        </div>
      )}
    </div>
  );
};

export default RuntimeActions;
