import { PlusSmall } from '@cloud-editor-mono/images/assets/icons';
import { isLocalBrick } from '@cloud-editor-mono/infrastructure';
import { ReactElement, useMemo } from 'react';

import { useI18n } from '../../../../../../i18n/useI18n';
import { XXSmall } from '../../../../../../typography';
import { BrickItem } from '../../../../brick-item';
import {
  ButtonAppearance,
  ButtonSize,
  ButtonVariant,
} from '../../../../essential/button';
import { IconButton } from '../../../../essential/icon-button';
import styles from '../../../app-lab-edit-section.module.scss';
import type { AppBrickVersionInfo } from '../../../appLabEditSection.type';
import { messages } from '../../../messages';
import type { EditorFilesPanelProps } from '../EditorFilesPanel';
import {
  GroupContextMenuAction,
  GroupContextMenuArea,
} from '../group-context-menu-area/GroupContextMenuArea';
import { GroupHeader } from '../group-header/GroupHeader';

type BricksGroupProps = Pick<
  EditorFilesPanelProps,
  'state' | 'isReadOnly' | 'brickActions' | 'collapsedGroups' | 'onToggleGroup'
>;

export function BricksGroup({
  state,
  isReadOnly,
  brickActions,
  collapsedGroups,
  onToggleGroup,
}: BricksGroupProps): ReactElement {
  const { formatMessage } = useI18n();
  const { openBricksPanel } = brickActions;
  const { bricks: isCollapsed } = collapsedGroups;
  const label = formatMessage(messages.bricksLabel);
  const actions: GroupContextMenuAction[] = [];

  if (!isReadOnly) {
    actions.push({
      id: 'add-brick',
      label: formatMessage(messages.addBrickButton),
      onAction: openBricksPanel,
    });
  }

  return (
    <div className={styles['app-bricks']}>
      <GroupHeader
        label={label}
        isCollapsed={isCollapsed}
        onToggle={(): void => onToggleGroup('bricks')}
      >
        <IconButton
          Icon={PlusSmall}
          label={formatMessage(messages.addBrickButton)}
          size={ButtonSize.XXSmall}
          variant={ButtonVariant.Tertiary}
          appearance={ButtonAppearance.LowContrast}
          disabled={isReadOnly}
          onClick={openBricksPanel}
        />
      </GroupHeader>
      {!isCollapsed && (
        <GroupContextMenuArea label={label} actions={actions}>
          <BricksContent
            state={state}
            isReadOnly={isReadOnly}
            brickActions={brickActions}
          />
        </GroupContextMenuArea>
      )}
    </div>
  );
}

type BricksContentProps = Pick<
  BricksGroupProps,
  'state' | 'isReadOnly' | 'brickActions'
>;

function BricksContent({
  state,
  isReadOnly,
  brickActions,
}: BricksContentProps): ReactElement | null {
  const {
    appBricks,
    bricks,
    selectedFile,
    setSelectedFile,
    onBrickDragStart,
    onBrickDragEnd,
  } = state;
  const { openDeleteAppBrickDialog, openRenameAppBrickDialog } = brickActions;
  const { formatMessage } = useI18n();
  const versions = useMemo(
    () => new Map(bricks?.map((brick) => [brick.id, brick.version])),
    [bricks],
  );
  const { appBrickVersions, boardName } = state;
  const getVersionWarning = (
    appVersion: AppBrickVersionInfo | undefined,
  ): string | undefined => {
    if (!appVersion) {
      return undefined;
    }
    const { version, isInstalled, isOrphan } = appVersion;
    if (isOrphan && version) {
      return formatMessage(messages.brickVersionRemoved, { version });
    }
    if (isInstalled) {
      return undefined;
    }
    if (!version) {
      return boardName
        ? formatMessage(messages.brickNotInstalled, { boardName })
        : formatMessage(messages.brickNotInstalledNoBoard);
    }
    return boardName
      ? formatMessage(messages.brickVersionNotInstalled, { version, boardName })
      : formatMessage(messages.brickVersionNotInstalledNoBoard, { version });
  };

  if (!appBricks) {
    return null;
  }
  if (appBricks.length === 0) {
    return (
      <XXSmall className={styles['app-empty']} truncate>
        {formatMessage(messages.noBricksAddedYet)}
      </XXSmall>
    );
  }

  return (
    <div className={styles['app-list']}>
      {appBricks.map((brick) => {
        const canRename = !isReadOnly && isLocalBrick(brick);
        const onDelete = isReadOnly
          ? undefined
          : (): void => openDeleteAppBrickDialog(brick);
        const onRename = canRename
          ? (): void => openRenameAppBrickDialog(brick)
          : undefined;

        const appVersion = brick.id ? appBrickVersions?.[brick.id] : undefined;
        const versionWarning = getVersionWarning(appVersion);

        return (
          <BrickItem
            key={brick.id}
            brick={brick}
            version={appVersion?.version ?? versions.get(brick.id)}
            versionWarning={versionWarning}
            selected={brick.id === selectedFile?.fileId}
            onClick={(): void => setSelectedFile(brick.id ?? '', true)}
            onDoubleClick={(): void => setSelectedFile(brick.id ?? '')}
            onDelete={onDelete}
            onRename={onRename}
            onDragStart={onBrickDragStart}
            onDragEnd={onBrickDragEnd}
          />
        );
      })}
    </div>
  );
}
