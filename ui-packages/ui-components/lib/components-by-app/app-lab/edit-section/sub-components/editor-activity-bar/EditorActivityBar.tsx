import {
  Brick,
  HardwareDiagram,
  MediaLibraryBooksNormal,
  NavigationSearch,
  OperationSidebar,
} from '@cloud-editor-mono/images/assets/icons';
import clsx from 'clsx';
import { ComponentProps, ReactElement } from 'react';

import { useI18n } from '../../../../../i18n/useI18n';
import {
  ButtonAppearance,
  ButtonSize,
  ButtonVariant,
} from '../../../essential/button';
import { IconButton } from '../../../essential/icon-button';
import { messages } from '../../messages';
import { SketchLibrariesButton } from '../sketch-libraries-button/SketchLibrariesButton';
import styles from './editor-activity-bar.module.scss';

interface EditorActivityBarProps {
  isCollapsed: boolean;
  isFilesPanelActive: boolean;
  isBricksPanelActive?: boolean;
  onToggleCollapsed: () => void;
  onOpenFilesPanel: () => void;
  onOpenBricksPanel: () => void;
  bricksDisabled: boolean;
  bricksLabel?: string;
  sketchLibrariesButtonProps: ComponentProps<typeof SketchLibrariesButton>;
  // Without it the bar has no Search button.
  search?: { label: string; isPanelActive: boolean; onOpenPanel: () => void };
}

export const EditorActivityBar = ({
  isCollapsed,
  isFilesPanelActive,
  isBricksPanelActive = false,
  onToggleCollapsed,
  onOpenFilesPanel,
  onOpenBricksPanel,
  bricksDisabled,
  bricksLabel,
  sketchLibrariesButtonProps,
  search,
}: EditorActivityBarProps): ReactElement => {
  const { formatMessage } = useI18n();
  const toggleLabel = formatMessage(
    isCollapsed ? messages.sidebarExpand : messages.sidebarCollapse,
  );
  const barClassName = clsx(styles['bar'], {
    [styles['collapsed']]: isCollapsed,
  });

  return (
    <nav
      className={barClassName}
      aria-label={formatMessage(messages.editorSidebar)}
    >
      <IconButton
        size={ButtonSize.XSmall}
        variant={ButtonVariant.Tertiary}
        appearance={ButtonAppearance.LowContrast}
        Icon={OperationSidebar}
        classes={{ button: styles['sidebar-toggle'] }}
        label={toggleLabel}
        aria-expanded={!isCollapsed}
        onClick={onToggleCollapsed}
      />
      <div className={styles['actions']}>
        <IconButton
          size={ButtonSize.XSmall}
          variant={ButtonVariant.Tertiary}
          appearance={ButtonAppearance.LowContrast}
          Icon={HardwareDiagram}
          label={formatMessage(messages.filesLabel)}
          aria-pressed={isFilesPanelActive}
          onClick={onOpenFilesPanel}
        />
        <IconButton
          size={ButtonSize.XSmall}
          variant={ButtonVariant.Tertiary}
          appearance={ButtonAppearance.LowContrast}
          Icon={Brick}
          classes={{ icon: styles['bricks-icon'] }}
          label={bricksLabel ?? formatMessage(messages.bricksLabel)}
          aria-pressed={isBricksPanelActive}
          onClick={onOpenBricksPanel}
          disabled={bricksDisabled}
        />
        <SketchLibrariesButton
          {...sketchLibrariesButtonProps}
          Icon={MediaLibraryBooksNormal}
          variant={ButtonVariant.Tertiary}
        />
        {search && (
          <IconButton
            size={ButtonSize.XSmall}
            variant={ButtonVariant.Tertiary}
            appearance={ButtonAppearance.LowContrast}
            Icon={NavigationSearch}
            label={search.label}
            aria-pressed={search.isPanelActive}
            onClick={search.onOpenPanel}
          />
        )}
      </div>
    </nav>
  );
};
