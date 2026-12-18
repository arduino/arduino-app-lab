import clsx from 'clsx';
import { FC, ReactElement, SVGProps } from 'react';

import { ArcSpinner } from '../../../../essential/loader';
import { useI18n, XSmall, XXSmall, XXXSmall } from '../../../shared';
import { ButtonSize } from '../button';
import { Menu, MenuButton, MenuItem, MenuTrigger } from '../menu';
import styles from './banner.module.scss';
import { messages } from './messages';

export type BannerAction = {
  id: string;
  label: string;
  icon?: FC<SVGProps<SVGSVGElement>>;
  isDestructive?: boolean;
  onSelect: () => void;
};

type BannerProgressRow = {
  id: string;
  label: string;
  progress?: number;
};

export type BannerProps = (
  | {
      type: 'waiting';
      title: string;
      description: string;
    }
  | {
      type: 'loading';
      title: string;
      progress?: number;
    }
  | {
      type: 'operation';
      title: string;
      description: string;
      // One box per operation.
      rows: BannerProgressRow[];
      actions?: BannerAction[];
    }
) & { className?: string };

const ProgressBar = ({ progress }: { progress: number }): ReactElement => (
  <div className={styles['progress-bar']}>
    <div className={clsx(styles['progress'], styles[`p${progress}`])} />
  </div>
);

const IndeterminateBar = (): ReactElement => (
  <div className={styles['waiting-indicator']}>
    <div className={styles['indicator']} />
  </div>
);

export const Banner = (props: BannerProps): ReactElement => {
  const { formatMessage } = useI18n();

  switch (props.type) {
    case 'waiting':
      return (
        <div
          className={clsx(styles['banner'], styles['waiting'], props.className)}
        >
          <XSmall className={styles['banner-title']}>{props.title}</XSmall>
          <XXSmall className={styles['banner-description']}>
            {props.description}
          </XXSmall>
          <div className={styles['waiting-indicator']}>
            <div className={styles['indicator']} />
          </div>
        </div>
      );
    case 'loading':
      return (
        <div
          className={clsx(styles['banner'], styles['loading'], props.className)}
        >
          {props.progress != null ? (
            <ProgressBar progress={props.progress} />
          ) : null}
          <div className={styles['banner-content']}>
            <ArcSpinner />
            <XXXSmall className={styles['banner-title']}>
              {props.title}
            </XXXSmall>
            {props.progress != null ? (
              <XXSmall className={styles['banner-description']}>
                {props.progress}%
              </XXSmall>
            ) : null}
          </div>
        </div>
      );
    case 'operation': {
      const { actions, rows } = props;

      return (
        <div
          className={clsx(
            styles['banner'],
            styles['operation'],
            props.className,
          )}
        >
          <div className={styles['operation-header']}>
            <XSmall className={styles['banner-title']}>{props.title}</XSmall>
            {actions?.length ? (
              <MenuTrigger
                placement="bottom end"
                popoverClassName={styles['operation-actions-popover']}
              >
                <MenuButton
                  label={formatMessage(messages.actionsLabel)}
                  size={ButtonSize.XXSmall}
                />
                <Menu size="small">
                  {actions.map((action) => (
                    <MenuItem
                      key={action.id}
                      id={action.id}
                      icon={action.icon}
                      isDestructive={action.isDestructive}
                      onAction={action.onSelect}
                    >
                      {action.label}
                    </MenuItem>
                  ))}
                </Menu>
              </MenuTrigger>
            ) : null}
          </div>
          <XXXSmall className={styles['banner-description']}>
            {props.description}
          </XXXSmall>
          {rows.map((row) => (
            <div key={row.id} className={styles['operation-progress']}>
              {row.progress != null ? (
                <ProgressBar progress={row.progress} />
              ) : (
                <IndeterminateBar />
              )}
              <div className={styles['banner-content']}>
                <ArcSpinner />
                <XXXSmall className={styles['banner-title']}>
                  {row.label}
                </XXXSmall>
                {row.progress != null ? (
                  <XXSmall className={styles['banner-description']}>
                    {row.progress}%
                  </XXSmall>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      );
    }
  }
};
