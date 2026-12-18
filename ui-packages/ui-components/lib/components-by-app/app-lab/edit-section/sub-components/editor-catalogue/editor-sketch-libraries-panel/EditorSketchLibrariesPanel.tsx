import {
  CaretDown,
  MediaLibraryBooksNormal,
} from '@cloud-editor-mono/images/assets/icons';
import { SketchLibrary } from '@cloud-editor-mono/infrastructure';
import clsx from 'clsx';
import { ReactElement, useEffect, useRef, useState } from 'react';

import { DeleteSketchLibraryDialog } from '../../../../../../dialogs/app-lab/delete-sketch-library-dialog/DeleteSketchLibraryDialog';
import { useI18n } from '../../../../../../i18n/useI18n';
import { XXSmall } from '../../../../../../typography';
import { ListSearchBarProps } from '../../../../list-search-bar';
import { messages } from '../../../messages';
import {
  EditorCatalogue,
  EditorCatalogueEmpty,
  EditorCatalogueSection,
  EditorCatalogueSkeleton,
} from '../EditorCatalogue';
import styles from './editor-sketch-libraries-panel.module.scss';
import {
  LibraryToRemove,
  SketchLibraryRow,
} from './sketch-library-row/SketchLibraryRow';
import { useLoadMoreOnScroll } from './useLoadMoreOnScroll';

const NEXT_PAGE_SKELETON_ROWS = 2;

export type EditorSketchLibrariesPanelLogic = () => {
  searchBarProps: ListSearchBarProps;
  query: string;
  installed: SketchLibrary[];
  available: SketchLibrary[];
  // Listed in their own section, after every other library.
  core: SketchLibrary[];
  coreLibraryIds: ReadonlySet<string>;
  isPending: boolean;
  appName?: string;
  appLibrariesById: Record<string, string>;
  installingLibraryId?: string;
  deletingLibraryId?: string;
  // Without a version the host installs the latest release.
  addSketchLibrary: (id: string, version?: string) => void;
  deleteSketchLibrary: (id: string, version: string) => Promise<boolean>;
  openExternalLink: (url: string) => void;
  hasMoreLibraries?: boolean;
  fetchMoreLibraries?: () => void;
  librarySearchIsFetchingMore?: boolean;
};

interface EditorSketchLibrariesPanelProps {
  logic: EditorSketchLibrariesPanelLogic;
  isReadOnly?: boolean;
  boardType?: string;
}

export function EditorSketchLibrariesPanel({
  logic,
  isReadOnly = false,
  boardType,
}: EditorSketchLibrariesPanelProps): ReactElement {
  const state = logic();
  const {
    searchBarProps,
    query,
    installed,
    available,
    core,
    isPending,
    appName,
    deleteSketchLibrary,
    hasMoreLibraries,
    fetchMoreLibraries,
    librarySearchIsFetchingMore,
  } = state;
  const { formatMessage } = useI18n();
  const [libraryToRemove, setLibraryToRemove] = useState<LibraryToRemove>();
  const [isRemoveDialogOpen, setIsRemoveDialogOpen] = useState(false);
  const openRemoveDialog = (library: LibraryToRemove): void => {
    setLibraryToRemove(library);
    setIsRemoveDialogOpen(true);
  };
  const confirmRemove = (): Promise<boolean> => {
    if (!isRemoveDialogOpen || !libraryToRemove) {
      return Promise.resolve(false);
    }
    return deleteSketchLibrary(libraryToRemove.id, libraryToRemove.version);
  };
  // A search opens the section and clearing it closes the section again.
  // Between two searches the user's toggle is kept.
  const [isCoreExpanded, setIsCoreExpanded] = useState(!!query);
  const [coreExpandedForQuery, setCoreExpandedForQuery] = useState(query);
  if (coreExpandedForQuery !== query) {
    setCoreExpandedForQuery(query);
    setIsCoreExpanded(!!query);
  }
  const hasResults =
    installed.length > 0 || available.length > 0 || core.length > 0;
  const nextPageRef = useLoadMoreOnScroll<HTMLDivElement>({
    enabled: !!hasMoreLibraries && !librarySearchIsFetchingMore,
    onLoadMore: fetchMoreLibraries,
  });
  // The host reports a failed search in a snackbar, so the panel passes no
  // error props: rows already loaded stay, and with none it shows the empty
  // state.
  return (
    <EditorCatalogue
      label={formatMessage(messages.sketchLibrariesLabel)}
      searchBarProps={searchBarProps}
      query={query}
      isPending={isPending}
      hasResults={hasResults}
      loadingLabel={formatMessage(messages.loadingSketchLibraries)}
      loadingContent={<EditorCatalogueSkeleton />}
      emptyContent={
        <EditorCatalogueEmpty icon={MediaLibraryBooksNormal}>
          {query
            ? formatMessage(messages.noLibrariesMatch, { query })
            : formatMessage(messages.noLibrariesFound)}
        </EditorCatalogueEmpty>
      }
    >
      <LibrarySection
        title={formatMessage(messages.installedLibraries)}
        libraries={installed}
        state={state}
        isReadOnly={isReadOnly}
        boardType={boardType}
        onRemoveLibrary={openRemoveDialog}
      />
      <LibrarySection
        title={formatMessage(messages.availableLibraries)}
        libraries={available}
        state={state}
        isReadOnly={isReadOnly}
        boardType={boardType}
        onRemoveLibrary={openRemoveDialog}
      />
      {hasMoreLibraries && (
        <div ref={nextPageRef} className={styles['next-page']}>
          {librarySearchIsFetchingMore && (
            <div
              role="status"
              aria-label={formatMessage(messages.loadingSketchLibraries)}
            >
              <EditorCatalogueSkeleton rows={NEXT_PAGE_SKELETON_ROWS} />
            </div>
          )}
        </div>
      )}
      {/* Shown below the next-page marker, the section would be pushed
          down by every page that loads. */}
      {!hasMoreLibraries && (
        <CoreLibrariesSection
          libraries={core}
          isExpanded={isCoreExpanded}
          onToggle={(): void => setIsCoreExpanded((expanded) => !expanded)}
          state={state}
          isReadOnly={isReadOnly}
          boardType={boardType}
          onRemoveLibrary={openRemoveDialog}
        />
      )}
      <DeleteSketchLibraryDialog
        libraryName={libraryToRemove?.name}
        appName={appName}
        open={isRemoveDialogOpen}
        onOpenChange={setIsRemoveDialogOpen}
        confirmAction={confirmRemove}
      />
    </EditorCatalogue>
  );
}

interface LibrarySectionProps {
  title: string;
  libraries: SketchLibrary[];
  state: ReturnType<EditorSketchLibrariesPanelLogic>;
  isReadOnly: boolean;
  boardType?: string;
  onRemoveLibrary: (library: LibraryToRemove) => void;
}
function LibrarySection({
  title,
  libraries,
  state,
  isReadOnly,
  boardType,
  onRemoveLibrary,
}: LibrarySectionProps): ReactElement | null {
  if (!libraries.length) {
    return null;
  }
  return (
    <EditorCatalogueSection title={title} className={styles['libraries']}>
      <LibraryRows
        libraries={libraries}
        state={state}
        isReadOnly={isReadOnly}
        boardType={boardType}
        onRemoveLibrary={onRemoveLibrary}
      />
    </EditorCatalogueSection>
  );
}

interface CoreLibrariesSectionProps extends Omit<LibrarySectionProps, 'title'> {
  isExpanded: boolean;
  onToggle: () => void;
}
function CoreLibrariesSection({
  libraries,
  isExpanded,
  onToggle,
  state,
  isReadOnly,
  boardType,
  onRemoveLibrary,
}: CoreLibrariesSectionProps): ReactElement | null {
  const { formatMessage } = useI18n();
  const sectionRef = useRef<HTMLElement>(null);
  // Set only by a click, so a section that mounts already open does not
  // move the list.
  const shouldScrollRef = useRef(false);
  useEffect(() => {
    if (!isExpanded || !shouldScrollRef.current) {
      return;
    }
    shouldScrollRef.current = false;
    // At the bottom of the list the opened rows would start below the
    // visible area.
    sectionRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }, [isExpanded]);
  if (!libraries.length) {
    return null;
  }
  const boardModel =
    boardType || formatMessage(messages.coreLibraryBoardFallback);
  const toggle = (): void => {
    shouldScrollRef.current = !isExpanded;
    onToggle();
  };
  return (
    <section ref={sectionRef} className={styles['libraries']}>
      <h3 className={styles['core-title']}>
        <button
          type="button"
          aria-expanded={isExpanded}
          onClick={toggle}
          className={clsx(
            styles['core-toggle'],
            !isExpanded && styles['collapsed'],
          )}
        >
          <CaretDown aria-hidden="true" className={styles['core-caret']} />
          <XXSmall semibold className={styles['truncate']}>
            {formatMessage(messages.coreLibraries, {
              count: libraries.length,
            })}
          </XXSmall>
        </button>
      </h3>
      {isExpanded && (
        <>
          <XXSmall className={styles['core-helper']}>
            {formatMessage(messages.coreLibrariesHelper, { boardModel })}
          </XXSmall>
          <LibraryRows
            libraries={libraries}
            state={state}
            isReadOnly={isReadOnly}
            boardType={boardType}
            onRemoveLibrary={onRemoveLibrary}
          />
        </>
      )}
    </section>
  );
}

function LibraryRows({
  libraries,
  state,
  isReadOnly,
  boardType,
  onRemoveLibrary,
}: Omit<LibrarySectionProps, 'title'>): ReactElement {
  return (
    <>
      {libraries.map((library) => (
        <SketchLibraryRow
          key={`${library.id}@${
            state.appLibrariesById[library.id ?? ''] ?? ''
          }`}
          library={library}
          state={state}
          isReadOnly={isReadOnly}
          boardType={boardType}
          onRemoveLibrary={onRemoveLibrary}
        />
      ))}
    </>
  );
}
