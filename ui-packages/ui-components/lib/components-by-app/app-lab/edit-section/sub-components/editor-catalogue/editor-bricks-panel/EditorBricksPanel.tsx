import {
  Brick as BrickIcon,
  Checkmark,
} from '@cloud-editor-mono/images/assets/icons';
import {
  BRICK_NOT_INSTALLED,
  BrickListItem,
} from '@cloud-editor-mono/infrastructure';
import { ReactElement } from 'react';
import { FormattedMessage } from 'react-intl';

import { ArduinoLoader } from '../../../../../../essential/loader';
import { useI18n } from '../../../../../../i18n/useI18n';
import { XXSmall, XXXSmall } from '../../../../../../typography';
import { BricksList } from '../../../../bricks-list';
import {
  Button,
  ButtonAppearance,
  ButtonSize,
  ButtonVariant,
} from '../../../../essential/button';
import { ListSearchBarProps } from '../../../../list-search-bar';
import { messages } from '../../../messages';
import { EditorCatalogue, EditorCatalogueSection } from '../EditorCatalogue';
import styles from './editor-bricks-panel.module.scss';

export type EditorBricksPanelLogic = () => {
  searchBarProps: ListSearchBarProps;
  query: string;
  added: BrickListItem[];
  available: BrickListItem[];
  isPending: boolean;
  isError: boolean;
  retry: () => void;
};

interface EditorBricksPanelProps {
  logic: EditorBricksPanelLogic;
  selectedBrickId?: string;
  onSelectBrick: (brick: BrickListItem) => void;
  onOpenBrick?: (brick: BrickListItem) => void;
  // When given, a row can be dropped on the editor to open the Brick.
  onBrickDragStart?: (brick: BrickListItem) => void;
  onBrickDragEnd?: () => void;
  onCreateBrick: () => void;
  onAddBrick: (brick: BrickListItem) => void;
  onRemoveBrick: (brick: BrickListItem) => void;
  pendingBrickIds?: string[];
  // Bricks that Add installs on the board first: the row shows "Downloading…".
  downloadingBrickIds?: string[];
  isReadOnly?: boolean;
  // The board has no internet: Add is disabled for a Brick that is not
  // installed, because Add downloads it first. Same rule as the Brick header.
  isBoardOffline?: boolean;
}

export function EditorBricksPanel({
  logic,
  selectedBrickId,
  onSelectBrick,
  onOpenBrick,
  onBrickDragStart,
  onBrickDragEnd,
  onCreateBrick,
  onAddBrick,
  onRemoveBrick,
  pendingBrickIds = [],
  downloadingBrickIds = [],
  isReadOnly = false,
  isBoardOffline = false,
}: EditorBricksPanelProps): ReactElement {
  const { searchBarProps, added, available, ...contentState } = logic();
  const { formatMessage } = useI18n();
  const sectionProps = {
    selectedBrickId,
    onSelectBrick,
    onOpenBrick,
    onBrickDragStart,
    onBrickDragEnd,
    pendingBrickIds,
    downloadingBrickIds,
  };
  const hasResults = added.length > 0 || available.length > 0;

  return (
    <EditorCatalogue
      {...contentState}
      label={formatMessage(messages.bricksLabel)}
      searchBarProps={searchBarProps}
      hasResults={hasResults}
      loadingLabel={formatMessage(messages.loadingBricks)}
      loadingContent={<ArduinoLoader />}
      errorMessage={formatMessage(messages.bricksLoadError)}
      footer={
        <div className={styles['footer']}>
          <BrickIcon aria-hidden="true" className={styles['footer-icon']} />
          <XXSmall semibold className={styles['footer-title']}>
            {formatMessage(messages.buildCustomBrick)}
          </XXSmall>
          <Button
            appearance={ButtonAppearance.LowContrast}
            disabled={isReadOnly}
            variant={ButtonVariant.Primary}
            size={ButtonSize.XXSmall}
            onClick={onCreateBrick}
          >
            {formatMessage(messages.createBrick)}
          </Button>
        </div>
      }
    >
      <BrickSection
        {...sectionProps}
        bricks={added}
        action="remove"
        onAction={onRemoveBrick}
        isActionDisabled={isReadOnly}
      />
      <BrickSection
        {...sectionProps}
        bricks={available}
        action="add"
        onAction={onAddBrick}
        isActionDisabled={isReadOnly}
        isBoardOffline={isBoardOffline}
      />
    </EditorCatalogue>
  );
}

const BRICK_LIST_CLASSES = { container: styles['brick-list'] };
const BRICK_ACTIONS = {
  add: {
    heading: messages.availableBricks,
    label: messages.addCatalogueItem,
    pendingLabel: messages.addingCatalogueItem,
    accessibleLabel: messages.addNamedItem,
    appearance: ButtonAppearance.Action,
  },
  remove: {
    heading: messages.addedBricks,
    label: messages.removeCatalogueItem,
    // Never shown: Remove opens a dialog and is never pending.
    pendingLabel: messages.removeCatalogueItem,
    accessibleLabel: messages.removeNamedItem,
    appearance: ButtonAppearance.Destructive,
  },
};

interface BrickSectionProps {
  bricks: BrickListItem[];
  selectedBrickId?: string;
  onSelectBrick: (brick: BrickListItem) => void;
  onOpenBrick?: (brick: BrickListItem) => void;
  onBrickDragStart?: (brick: BrickListItem) => void;
  onBrickDragEnd?: () => void;
  action: keyof typeof BRICK_ACTIONS;
  onAction: (brick: BrickListItem) => void;
  pendingBrickIds: string[];
  downloadingBrickIds: string[];
  isActionDisabled: boolean;
  isBoardOffline?: boolean;
}

function BrickSection({
  bricks,
  selectedBrickId,
  onSelectBrick,
  onOpenBrick,
  onBrickDragStart,
  onBrickDragEnd,
  onAction,
  action,
  pendingBrickIds,
  downloadingBrickIds,
  isActionDisabled,
  isBoardOffline = false,
}: BrickSectionProps): ReactElement | null {
  const { formatMessage } = useI18n();
  if (bricks.length === 0) {
    return null;
  }
  const selectedBrick = bricks.find((brick) => brick.id === selectedBrickId);
  const renderActions = (brick: BrickListItem): ReactElement => {
    // addBrick keeps the id pending after the refetch moves the Brick to
    // Added, so only the Add action may read it.
    const isDownloading =
      action === 'add' && downloadingBrickIds.includes(brick.id ?? '');
    const isPending =
      isDownloading ||
      (action === 'add' && pendingBrickIds.includes(brick.id ?? ''));
    const needsInternet =
      isBoardOffline && brick.status === BRICK_NOT_INSTALLED;
    const isDisabled = isActionDisabled || needsInternet;
    return (
      <BrickAction
        brick={brick}
        action={action}
        onAction={onAction}
        isPending={isPending}
        isDownloading={isDownloading}
        isDisabled={isDisabled}
      />
    );
  };
  const renderStatus = action === 'remove' ? renderAddedBrickStatus : undefined;
  return (
    <EditorCatalogueSection
      title={formatMessage(BRICK_ACTIONS[action].heading)}
    >
      <BricksList
        bricks={bricks}
        classes={BRICK_LIST_CLASSES}
        renderActions={renderActions}
        renderStatus={renderStatus}
        brickSize="medium"
        selectedBrick={selectedBrick}
        onClick={onSelectBrick}
        onDoubleClick={onOpenBrick}
        onDragStart={onBrickDragStart}
        onDragEnd={onBrickDragEnd}
        appearance="flat"
        showAiBadge={false}
        showAuthorIcon
        autoFocus={false}
      />
    </EditorCatalogueSection>
  );
}

interface BrickActionProps {
  brick: BrickListItem;
  action: keyof typeof BRICK_ACTIONS;
  isPending: boolean;
  isDownloading: boolean;
  isDisabled: boolean;
  onAction: (brick: BrickListItem) => void;
}
function BrickAction({
  brick,
  action,
  isPending,
  isDownloading,
  isDisabled,
  onAction,
}: BrickActionProps): ReactElement {
  const { formatMessage } = useI18n();
  const { label, pendingLabel, accessibleLabel, appearance } =
    BRICK_ACTIONS[action];
  let buttonLabel = label;
  if (isDownloading) {
    buttonLabel = messages.downloadingCatalogueItem;
  } else if (isPending) {
    buttonLabel = pendingLabel;
  }
  return (
    <Button
      size={ButtonSize.XXSmall}
      variant={ButtonVariant.Secondary}
      appearance={appearance}
      loading={isPending}
      disabled={isDisabled}
      aria-label={formatMessage(accessibleLabel, { name: brick.name })}
      onClick={(): void => onAction(brick)}
    >
      {formatMessage(buttonLabel)}
    </Button>
  );
}

function renderAddedBrickStatus(): ReactElement {
  return (
    <span className={styles['added-status']}>
      <Checkmark aria-hidden="true" />
      <XXXSmall>
        <FormattedMessage {...messages.brickAdded} />
      </XXXSmall>
    </span>
  );
}
