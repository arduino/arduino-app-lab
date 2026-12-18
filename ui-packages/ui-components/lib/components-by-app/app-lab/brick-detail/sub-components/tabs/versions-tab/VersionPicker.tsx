import {
  Checkmark,
  InfoIconOutline,
} from '@cloud-editor-mono/images/assets/icons';
import clsx from 'clsx';
import { ReactElement, useState } from 'react';
import { usePress } from 'react-aria';
import { Key, Selection } from 'react-aria-components';

import { PinBrickVersionDialog } from '../../../../../../dialogs/app-lab/pin-brick-version-dialog/PinBrickVersionDialog';
import { UseLatestBrickVersionDialog } from '../../../../../../dialogs/app-lab/use-latest-brick-version-dialog/UseLatestBrickVersionDialog';
import { useI18n } from '../../../../../../i18n/useI18n';
import { XSmall, XXSmall } from '../../../../../../typography';
import {
  Button,
  ButtonSize,
  ButtonVariant,
} from '../../../../essential/button';
import {
  Table,
  TableBody,
  TableCell,
  TableColumn,
  TableContainer,
  TableHeader,
  TableRow,
} from '../../../../essential/table';
import { useTooltip } from '../../../../essential/tooltip';
import {
  BrickAppVersionState,
  BrickVersionRow,
  BrickVersionsState,
} from '../../../BrickDetail.type';
import { messages } from '../../../messages';
import { formatVersionSize, getVersionColumns } from './versionFormat';
import styles from './versions-tab.module.scss';
import { VersionWarning } from './VersionWarning';

const LATEST_VALUE = 'latest';

const RadioMark: React.FC<{ isSelected: boolean }> = ({
  isSelected,
}: {
  isSelected: boolean;
}) => (
  <span
    aria-hidden="true"
    className={clsx(styles['radio'], {
      [styles['radio-selected']]: isSelected,
    })}
  />
);

const LatestInfo: React.FC = () => {
  const { formatMessage } = useI18n();
  const { props, renderTooltip } = useTooltip({
    content: formatMessage(messages.versionsLatestTooltip),
  });
  return (
    <span {...props} className={styles['tooltip-anchor']}>
      <InfoIconOutline
        role="img"
        aria-label={formatMessage(messages.versionsLatestInfoLabel)}
        className={styles['info-icon']}
      />
      {renderTooltip()}
    </span>
  );
};

// A native button inside a selectable TableRow loses its press to the row's
// usePress: the row is selected on pointerdown and Space is prevented. usePress
// here claims the press first; it is a hook, hence a component.
const InstallButton: React.FC<{
  version: string;
  isPending: boolean;
  isDisabled: boolean;
  onPress: () => void;
}> = ({
  version,
  isPending,
  isDisabled,
  onPress,
}: {
  version: string;
  isPending: boolean;
  isDisabled: boolean;
  onPress: () => void;
}) => {
  const { formatMessage } = useI18n();
  const { pressProps } = usePress({
    onPress,
    isDisabled: isPending || isDisabled,
  });
  return (
    <Button
      {...pressProps}
      size={ButtonSize.XSmall}
      variant={ButtonVariant.Secondary}
      loading={isPending}
      disabled={isDisabled}
      aria-label={formatMessage(messages.versionsInstallLabel, { version })}
    >
      {formatMessage(
        isPending ? messages.versionsInstalling : messages.versionsInstall,
      )}
    </Button>
  );
};

export interface VersionPickerProps {
  brickName: string;
  versions: BrickVersionsState;
  app: BrickAppVersionState;
  // false: the Brick can no longer be installed (its author removed it from
  // GitHub), so only the versions on the board can be chosen.
  canInstall?: boolean;
  // The board is offline: the install buttons show, disabled, and only the
  // versions on the board can be chosen.
  isInstallDisabled?: boolean;
  // true: the author removed the whole Brick. Its notice says so, so the rows
  // do not repeat it.
  isDeprecated?: boolean;
}

type PendingChoice =
  | { kind: 'pin'; row: BrickVersionRow }
  | { kind: 'latest' }
  | undefined;

// The editor Versions tab: choose the version the open App uses.
export const VersionPicker: React.FC<VersionPickerProps> = ({
  brickName,
  versions,
  app,
  canInstall = true,
  isInstallDisabled = false,
  isDeprecated = false,
}: VersionPickerProps) => {
  const { formatMessage } = useI18n();
  const { rows, pendingVersions, boardName, install } = versions;
  const { appName, isReadOnly, choice, pin, selectLatest } = app;
  const [pending, setPending] = useState<PendingChoice>();
  const latest = rows.find((row) => row.isLatest);
  const { hasSize } = getVersionColumns(rows);
  const selectedValue =
    choice.mode === 'latest' ? LATEST_VALUE : choice.version;

  const onSelectionChange = (selection: Selection): void => {
    if (selection === 'all') {
      return;
    }
    const [value] = [...selection];
    if (value === undefined || value === selectedValue) {
      return;
    }
    if (value === LATEST_VALUE) {
      setPending({ kind: 'latest' });
      return;
    }
    const row = rows.find((r) => r.version === value);
    if (row) {
      setPending({ kind: 'pin', row });
    }
  };
  const allKeys: Key[] = [LATEST_VALUE, ...rows.map((row) => row.version)];
  const notInstalledKeys: Key[] = [
    ...(latest && !latest.isInstalled ? [LATEST_VALUE] : []),
    ...rows.filter((row) => !row.isInstalled).map((row) => row.version),
  ].filter((key) => key !== selectedValue);
  let disabledKeys: Key[] | undefined;
  if (isReadOnly) {
    disabledKeys = allKeys;
  } else if (!canInstall || isInstallDisabled) {
    disabledKeys = notInstalledKeys;
  }

  const notInstalledText = (version: string): string =>
    boardName
      ? formatMessage(messages.versionNotInstalled, { version, boardName })
      : formatMessage(messages.versionNotInstalledNoBoard, { version });

  const renderStatus = (
    value: string,
    row: BrickVersionRow | undefined,
  ): ReactElement => {
    const isSelected = value === selectedValue;
    // The Latest row stands for the latest version's install state.
    const target = value === LATEST_VALUE ? latest : row;
    const isPending = !!target && pendingVersions.includes(target.version);
    const showInstall =
      canInstall &&
      !!target &&
      !target.isInstalled &&
      (isSelected || value !== LATEST_VALUE);
    const isRemoved =
      !isDeprecated &&
      !!target?.isOrphan &&
      (isSelected || value !== LATEST_VALUE);
    return (
      <span className={styles['cell-action']}>
        {isSelected && (
          <span className={styles['in-use']}>
            <Checkmark aria-hidden="true" className={styles['in-use-icon']} />
            <XXSmall semibold>{formatMessage(messages.versionsInUse)}</XXSmall>
          </span>
        )}
        {isSelected && target && !target.isInstalled && (
          <VersionWarning text={notInstalledText(target.version)} />
        )}
        {isRemoved && target && (
          <VersionWarning
            text={formatMessage(messages.versionRemovedByAuthor, {
              version: target.version,
            })}
          />
        )}
        {showInstall && target && (
          <InstallButton
            version={target.version}
            isPending={isPending}
            isDisabled={isInstallDisabled}
            onPress={(): void => {
              install(target.version).catch(() => undefined);
            }}
          />
        )}
      </span>
    );
  };

  return (
    <div className={styles['tab']}>
      <TableContainer>
        <Table
          aria-label={formatMessage(messages.versionsPickerLabel, { appName })}
          className={clsx(styles['picker'], {
            [styles['picker-read-only']]: isReadOnly,
          })}
          keyboardNavigationBehavior="tab"
          selectionMode="single"
          selectionBehavior="replace"
          disallowEmptySelection
          selectedKeys={[selectedValue]}
          onSelectionChange={onSelectionChange}
          disabledKeys={disabledKeys}
        >
          <TableHeader>
            <TableColumn isRowHeader width={252} minWidth={160}>
              {formatMessage(messages.versionsColumnVersion)}
            </TableColumn>
            {hasSize && (
              <TableColumn width={80} minWidth={64}>
                {formatMessage(messages.versionsColumnSize)}
              </TableColumn>
            )}
            <TableColumn width="1fr" minWidth={120} hideLabel>
              {formatMessage(messages.versionsColumnStatus)}
            </TableColumn>
          </TableHeader>
          <TableBody>
            <TableRow
              id={LATEST_VALUE}
              textValue={formatMessage(messages.versionsLatestRowNoVersion)}
            >
              <TableCell>
                <span className={styles['cell-name']}>
                  <RadioMark isSelected={selectedValue === LATEST_VALUE} />
                  <XSmall semibold className={styles['version-name']}>
                    {formatMessage(messages.versionsLatestRowNoVersion)}
                    {latest && (
                      <>
                        {' '}
                        <span className={styles['latest-version']}>
                          {formatMessage(messages.versionsLatestRowVersion, {
                            version: latest.version,
                          })}
                        </span>
                      </>
                    )}
                  </XSmall>
                  <LatestInfo />
                </span>
              </TableCell>
              {hasSize && (
                <TableCell emptyValue={null}>
                  {latest && formatVersionSize(latest.sizeBytes)}
                </TableCell>
              )}
              <TableCell
                textValue={formatMessage(messages.versionsColumnStatus)}
              >
                {renderStatus(LATEST_VALUE, undefined)}
              </TableCell>
            </TableRow>
            {rows.map((row) => (
              <TableRow
                key={row.version}
                id={row.version}
                textValue={row.version}
                className={clsx({
                  [styles['row-not-installed']]: !row.isInstalled,
                })}
              >
                <TableCell>
                  <span className={styles['cell-name']}>
                    <RadioMark isSelected={selectedValue === row.version} />
                    <XSmall semibold className={styles['version-name']}>
                      {row.version}
                    </XSmall>
                    {choice.mode === 'pinned' &&
                      selectedValue === row.version && (
                        <XXSmall className={styles['pinned']}>
                          {formatMessage(messages.versionsPinned)}
                        </XXSmall>
                      )}
                  </span>
                </TableCell>
                {hasSize && (
                  <TableCell>{formatVersionSize(row.sizeBytes)}</TableCell>
                )}
                <TableCell
                  textValue={formatMessage(messages.versionsColumnStatus)}
                >
                  {renderStatus(row.version, row)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
      {pending?.kind === 'pin' && (
        <PinBrickVersionDialog
          open
          onOpenChange={(open): void => {
            if (!open) {
              setPending(undefined);
            }
          }}
          brickName={brickName}
          appName={appName}
          version={pending.row.version}
          isInstalled={pending.row.isInstalled}
          onConfirm={(): Promise<void> | void => {
            if (pending.row.isInstalled) {
              return pin(pending.row.version);
            }
            // The install shows on the row's button, so the dialog closes
            // now. pin reports a failure itself.
            pin(pending.row.version).catch(() => undefined);
          }}
        />
      )}
      {pending?.kind === 'latest' && (
        <UseLatestBrickVersionDialog
          open
          onOpenChange={(open): void => {
            if (!open) {
              setPending(undefined);
            }
          }}
          brickName={brickName}
          onConfirm={selectLatest}
        />
      )}
    </div>
  );
};
