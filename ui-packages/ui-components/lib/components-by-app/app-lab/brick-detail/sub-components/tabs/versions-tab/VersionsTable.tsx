import { Bin } from '@cloud-editor-mono/images/assets/icons';
import { ReactElement, useState } from 'react';

import { UninstallBrickVersionDialog } from '../../../../../../dialogs/app-lab/uninstall-brick-version-dialog/UninstallBrickVersionDialog';
import { useI18n } from '../../../../../../i18n/useI18n';
import { XXSmall } from '../../../../../../typography';
import {
  Button,
  ButtonSize,
  ButtonVariant,
} from '../../../../essential/button';
import {
  Menu,
  MenuButton,
  MenuItem,
  MenuTrigger,
} from '../../../../essential/menu';
import {
  Table,
  TableBody,
  TableCell,
  TableColumn,
  TableContainer,
  TableHeader,
  TableRow,
} from '../../../../essential/table';
import { BrickVersionRow, BrickVersionsState } from '../../../BrickDetail.type';
import { messages } from '../../../messages';
import { formatVersionSize, getVersionColumns } from './versionFormat';
import styles from './versions-tab.module.scss';
import { VersionWarning } from './VersionWarning';

export interface VersionsTableProps {
  brickName: string;
  versions: BrickVersionsState;
  // From the Brick's used_by_apps: true when any App uses any version.
  isBrickUsedByApps: boolean;
  // false for a Deprecated Brick: its versions that are not on the board can
  // no longer be installed.
  canInstall?: boolean;
  // The board is offline: the install buttons show, disabled.
  isInstallDisabled?: boolean;
  // true: the author removed the whole Brick. Its notice says so, so the rows
  // do not repeat it.
  isDeprecated?: boolean;
}

const LATEST_ROW_ID = 'latest';

// The Bricks page Versions tab: install and uninstall each version.
export const VersionsTable: React.FC<VersionsTableProps> = ({
  brickName,
  versions,
  isBrickUsedByApps,
  canInstall = true,
  isInstallDisabled = false,
  isDeprecated = false,
}: VersionsTableProps) => {
  const { formatMessage } = useI18n();
  const { rows, pendingVersions, boardName, install, uninstall } = versions;
  const [uninstallTarget, setUninstallTarget] = useState<{
    row: BrickVersionRow;
    isLastInstalled: boolean;
    isUsedByApps?: boolean;
  }>();
  const installedCount = rows.filter((row) => row.isInstalled).length;
  const latest = rows.find((row) => row.isLatest);
  const { hasSize, hasUsedBy } = getVersionColumns(rows);
  // With no "Used by" column, the version column takes the free width.
  const versionColumnWidth = hasUsedBy ? 252 : '1fr';

  const renderUsedBy = (apps: string[] = []): ReactElement => (
    <TableCell
      textValue={apps.join(', ')}
      emptyValue={formatMessage(messages.versionsNotUsed)}
    >
      {apps.length > 0 && (
        <span className={styles['cell-text']} title={apps.join(', ')}>
          {apps.join(', ')}
        </span>
      )}
    </TableCell>
  );

  // Removing the last installed version removes the Brick, so every App that
  // uses the Brick stops running, whatever version it uses.
  const getUsage = (
    row: BrickVersionRow,
    isLastInstalled: boolean,
  ): boolean | undefined => {
    if (isLastInstalled) {
      return isBrickUsedByApps;
    }
    if (row.usedByAppCount === undefined) {
      return undefined;
    }
    return row.usedByAppCount > 0;
  };

  const openUninstall = (row: BrickVersionRow): void => {
    const isLastInstalled = installedCount === 1;
    setUninstallTarget({
      row,
      isLastInstalled,
      isUsedByApps: getUsage(row, isLastInstalled),
    });
  };

  const renderAction = (row: BrickVersionRow): ReactElement | null => {
    if (!row.isInstalled && !canInstall) {
      return null;
    }
    if (!row.isInstalled) {
      const isPending = pendingVersions.includes(row.version);
      return (
        <Button
          size={ButtonSize.XSmall}
          variant={ButtonVariant.Secondary}
          loading={isPending}
          disabled={isInstallDisabled}
          aria-label={formatMessage(messages.versionsInstallLabel, {
            version: row.version,
          })}
          onClick={(): void => {
            install(row.version).catch(() => undefined);
          }}
        >
          {formatMessage(
            isPending ? messages.versionsInstalling : messages.versionsInstall,
          )}
        </Button>
      );
    }
    return (
      <MenuTrigger placement="bottom end">
        <MenuButton
          label={formatMessage(messages.versionsRowMenuLabel, {
            version: row.version,
          })}
        />
        <Menu size="small">
          <MenuItem
            id="uninstall-version"
            icon={Bin}
            isDestructive
            onAction={(): void => openUninstall(row)}
          >
            {formatMessage(messages.versionsUninstall, {
              version: row.version,
            })}
          </MenuItem>
        </Menu>
      </MenuTrigger>
    );
  };

  const uninstallSize = formatVersionSize(uninstallTarget?.row.sizeBytes);

  return (
    <div className={styles['tab']}>
      <XXSmall className={styles['intro']}>
        {formatMessage(messages.versionsIntro)}
      </XXSmall>
      <TableContainer>
        <Table
          aria-label={formatMessage(messages.versionsTab)}
          keyboardNavigationBehavior="tab"
        >
          <TableHeader>
            <TableColumn isRowHeader width={versionColumnWidth} minWidth={120}>
              {formatMessage(messages.versionsColumnVersion)}
            </TableColumn>
            {hasSize && (
              <TableColumn width={80} minWidth={64}>
                {formatMessage(messages.versionsColumnSize)}
              </TableColumn>
            )}
            {hasUsedBy && (
              <TableColumn width="1fr" minWidth={96}>
                {formatMessage(messages.versionsColumnUsedBy)}
              </TableColumn>
            )}
            <TableColumn isActions hideLabel>
              {formatMessage(messages.versionsColumnActions)}
            </TableColumn>
          </TableHeader>
          <TableBody>
            {latest && (
              <TableRow
                id={LATEST_ROW_ID}
                textValue={formatMessage(messages.versionsLatestRowNoVersion)}
              >
                <TableCell
                  textValue={formatMessage(messages.versionsLatestRow, {
                    version: latest.version,
                  })}
                >
                  <span className={styles['cell-text']}>
                    {formatMessage(messages.versionsLatestRowNoVersion)}{' '}
                    <span className={styles['latest-version']}>
                      {formatMessage(messages.versionsLatestRowVersion, {
                        version: latest.version,
                      })}
                    </span>
                  </span>
                </TableCell>
                {hasSize && (
                  <TableCell>{formatVersionSize(latest.sizeBytes)}</TableCell>
                )}
                {hasUsedBy && renderUsedBy(latest.usedByLatest)}
                <TableCell
                  textValue={formatMessage(messages.versionsColumnActions)}
                  emptyValue={null}
                />
              </TableRow>
            )}
            {rows.map((row) => (
              <TableRow key={row.version} id={row.version}>
                <TableCell textValue={row.version}>
                  <span className={styles['cell-text']}>{row.version}</span>
                </TableCell>
                {hasSize && (
                  <TableCell>{formatVersionSize(row.sizeBytes)}</TableCell>
                )}
                {hasUsedBy && renderUsedBy(row.pinnedBy)}
                <TableCell
                  textValue={formatMessage(messages.versionsColumnActions)}
                >
                  <span className={styles['cell-action']}>
                    {!isDeprecated && row.isOrphan && (
                      <VersionWarning
                        text={formatMessage(messages.versionRemovedByAuthor, {
                          version: row.version,
                        })}
                      />
                    )}
                    {renderAction(row)}
                  </span>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
      {uninstallTarget && (
        <UninstallBrickVersionDialog
          open
          onOpenChange={(open): void => {
            if (!open) {
              setUninstallTarget(undefined);
            }
          }}
          brickName={brickName}
          version={uninstallTarget.row.version}
          size={uninstallSize}
          boardName={boardName}
          isUsedByApps={uninstallTarget.isUsedByApps}
          isLastInstalled={uninstallTarget.isLastInstalled}
          onConfirm={(): Promise<void> =>
            uninstall(uninstallTarget.row.version)
          }
        />
      )}
    </div>
  );
};
