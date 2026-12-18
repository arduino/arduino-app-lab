import {
  CaretDown as CaretDownIcon,
  CloseX as CloseXIcon,
  NavigationSearch as SearchIcon,
  OperationFilter as FilterIcon,
} from '@cloud-editor-mono/images/assets/icons';
import clsx from 'clsx';
import {
  KeyboardEvent,
  ReactElement,
  ReactNode,
  Ref,
  useEffect,
  useRef,
  useState,
} from 'react';

import ProgressBar from '../../../essential/progress-bar/ProgressBar';
import { useI18n } from '../../../i18n/useI18n';
import BrickIcon from '../brick-icon/BrickIcon';
import { Button } from '../essential/button/Button';
import {
  ButtonAppearance,
  ButtonSize,
  ButtonVariant,
} from '../essential/button/Button.type';
import { IconButton } from '../essential/icon-button/IconButton';
import { useTooltip } from '../essential/tooltip';
import { messages } from './messages';
import styles from './search-in-files.module.scss';
import {
  SearchInFilesLogic,
  SearchInFilesMatch,
  SearchInFilesOptionId,
  SearchInFilesRow,
  SearchInFilesSection,
} from './searchInFiles.type';

// Text kept before the occurrence, so a match far into a long line stays visible.
const MAX_TEXT_BEFORE = 16;

const OPTION_TOGGLES: {
  id: SearchInFilesOptionId;
  text: string;
  label: typeof messages.matchCase;
}[] = [
  { id: 'matchCase', text: 'Aa', label: messages.matchCase },
  { id: 'wholeWord', text: 'am', label: messages.matchWholeWord },
  { id: 'regex', text: '.*', label: messages.useRegex },
];

type OptionToggleProps = {
  text: string;
  label: string;
  isOn: boolean;
  underline?: boolean;
  onToggle: () => void;
};

const OptionToggle = ({
  text,
  label,
  isOn,
  underline,
  onToggle,
}: OptionToggleProps): ReactElement => {
  const { props: tooltipProps, renderTooltip } = useTooltip({
    content: label,
  });
  return (
    <span {...tooltipProps} className={styles['option-container']}>
      <button
        type="button"
        className={clsx(styles['option'], isOn && styles['option-on'])}
        aria-label={label}
        aria-pressed={isOn}
        onClick={onToggle}
      >
        <span className={clsx(underline && styles['option-underline'])}>
          {text}
        </span>
      </button>
      {renderTooltip()}
    </span>
  );
};

type FieldProps = {
  value: string;
  placeholder: string;
  label: string;
  onChange: (value: string) => void;
  onKeyDown?: (event: KeyboardEvent<HTMLInputElement>) => void;
  icon?: ReactNode;
  hasError?: boolean;
  inputRef?: Ref<HTMLInputElement>;
  children?: ReactNode;
};

const Field = ({
  value,
  placeholder,
  label,
  onChange,
  onKeyDown,
  icon,
  hasError,
  inputRef,
  children,
}: FieldProps): ReactElement => (
  <div className={clsx(styles['field'], hasError && styles['field-error'])}>
    {icon}
    <input
      ref={inputRef}
      className={styles['field-input']}
      type="text"
      spellCheck={false}
      autoComplete="off"
      value={value}
      placeholder={placeholder}
      aria-label={label}
      aria-invalid={hasError || undefined}
      onChange={(e): void => onChange(e.target.value)}
      onKeyDown={onKeyDown}
    />
    {children}
  </div>
);

type MatchTextProps = { match: SearchInFilesMatch };

// The line around the occurrence, with the occurrence (and its replacement) marked.
const MatchText = ({ match }: MatchTextProps): ReactElement => {
  const from = Math.max(0, match.start - match.previewStart);
  const to = Math.max(from, match.end - match.previewStart);
  const fullBefore = match.preview.slice(0, from).trimStart();
  const before =
    fullBefore.length > MAX_TEXT_BEFORE
      ? `…${fullBefore.slice(-MAX_TEXT_BEFORE)}`
      : fullBefore;
  const found = match.preview.slice(from, to);
  const after = match.preview.slice(to);
  const replacing = match.replacement !== undefined;
  return (
    <span className={styles['match-text']}>
      <span className={styles['match-line']}>{`${match.line}: `}</span>
      {before}
      <span
        className={clsx(
          styles['match-found'],
          replacing && styles['match-removed'],
        )}
      >
        {found}
      </span>
      {replacing && (
        <span className={styles['match-added']}>{match.replacement}</span>
      )}
      {after}
    </span>
  );
};

// Rows are clicked with the pointer; Enter and Space do the same from the keyboard.
const onActivateKey =
  (activate: () => void) =>
  (event: KeyboardEvent<HTMLElement>): void => {
    if (event.target !== event.currentTarget) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      activate();
    }
  };

type DismissButtonProps = { label: string; onPress: () => void };

const DismissButton = ({
  label,
  onPress,
}: DismissButtonProps): ReactElement => (
  <button
    type="button"
    className={styles['dismiss']}
    aria-label={label}
    title={label}
    onClick={(e): void => {
      e.stopPropagation();
      onPress();
    }}
  >
    <CloseXIcon aria-hidden="true" />
  </button>
);

type ResultsSectionProps = {
  section: SearchInFilesSection;
  title: string;
  collapsedRows: Set<string>;
  toggleRow: (id: string) => void;
  selectedMatchId?: string;
  openMatch: ReturnType<SearchInFilesLogic>['openMatch'];
  dismissRow: ReturnType<SearchInFilesLogic>['dismissRow'];
  dismissMatch: ReturnType<SearchInFilesLogic>['dismissMatch'];
  renderFileIcon: ReturnType<SearchInFilesLogic>['renderFileIcon'];
};

const ResultsSection = ({
  section,
  title,
  collapsedRows,
  toggleRow,
  selectedMatchId,
  openMatch,
  dismissRow,
  dismissMatch,
  renderFileIcon,
}: ResultsSectionProps): ReactElement => {
  const { formatMessage } = useI18n();
  const [collapsed, setCollapsed] = useState(false);
  const dismissLabel = formatMessage(messages.dismiss);

  const renderRow = (row: SearchInFilesRow): ReactElement => {
    const rowCollapsed = collapsedRows.has(row.id);
    return (
      <li key={row.id} className={styles['row-group']}>
        <div
          role="treeitem"
          aria-expanded={!rowCollapsed}
          aria-selected={false}
          tabIndex={-1}
          className={clsx(styles['row'], styles['file-row'])}
          onClick={(): void => toggleRow(row.id)}
          onKeyDown={onActivateKey((): void => toggleRow(row.id))}
        >
          <CaretDownIcon
            aria-hidden="true"
            className={clsx(
              styles['chevron'],
              rowCollapsed && styles['chevron-collapsed'],
            )}
          />
          {row.kind === 'brick-page' ? (
            <span className={styles['brick-pictogram']} aria-hidden="true">
              <BrickIcon category={row.brickCategory} size="xsmall" />
            </span>
          ) : (
            <span className={styles['file-icon']} aria-hidden="true">
              {renderFileIcon(row.fileName)}
            </span>
          )}
          <span className={styles['row-name']}>{row.name}</span>
          {row.detail && (
            <span className={styles['row-detail']}>{row.detail}</span>
          )}
          {rowCollapsed && (
            <span className={styles['counter']}>{row.matches.length}</span>
          )}
          <DismissButton
            label={dismissLabel}
            onPress={(): void => dismissRow(row)}
          />
        </div>
        {!rowCollapsed && (
          <ul role="group" className={styles['matches']}>
            {row.matches.map((match) => (
              <li
                key={match.id}
                role="treeitem"
                aria-selected={match.id === selectedMatchId}
                tabIndex={-1}
                className={clsx(
                  styles['row'],
                  styles['match-row'],
                  match.id === selectedMatchId && styles['row-selected'],
                )}
                onClick={(): void => openMatch(row, match)}
                onKeyDown={onActivateKey((): void => openMatch(row, match))}
              >
                <MatchText match={match} />
                <DismissButton
                  label={dismissLabel}
                  onPress={(): void => dismissMatch(match)}
                />
              </li>
            ))}
          </ul>
        )}
      </li>
    );
  };

  return (
    <div className={styles['section']} data-section={section.id}>
      <button
        type="button"
        className={styles['section-header']}
        aria-expanded={!collapsed}
        onClick={(): void => setCollapsed((prev) => !prev)}
      >
        <CaretDownIcon
          aria-hidden="true"
          className={clsx(
            styles['chevron'],
            collapsed && styles['chevron-collapsed'],
          )}
        />
        <span className={styles['section-title']}>{title}</span>
      </button>
      {!collapsed && (
        <ul role="tree" aria-label={title} className={styles['rows']}>
          {section.rows.map(renderRow)}
        </ul>
      )}
    </div>
  );
};

type SearchInFilesProps = {
  logic: SearchInFilesLogic;
  // Changes when the host asks for the view: the field takes focus.
  focusRequest?: number;
};

export const SearchInFiles = ({
  logic,
  focusRequest,
}: SearchInFilesProps): ReactElement => {
  const {
    query,
    setQuery,
    runSearch,
    clearSearch,
    options,
    toggleOption,
    replaceOpen,
    toggleReplace,
    replaceText,
    setReplaceText,
    canReplace,
    replaceAll,
    filtersOpen,
    toggleFilters,
    include,
    setInclude,
    exclude,
    setExclude,
    isSearching,
    isReplacing,
    error,
    summary,
    sections,
    resultsId,
    selectedMatchId,
    openMatch,
    dismissRow,
    dismissMatch,
    renderFileIcon,
  } = logic();
  const { formatMessage } = useI18n();
  const inputRef = useRef<HTMLInputElement>(null);
  const replaceInputRef = useRef<HTMLInputElement>(null);
  const includeInputRef = useRef<HTMLInputElement>(null);
  const [collapsedRows, setCollapsedRows] = useState<{
    resultsId: number;
    ids: Set<string>;
  }>({ resultsId, ids: new Set() });
  // A new search expands every row again.
  const currentCollapsed =
    collapsedRows.resultsId === resultsId
      ? collapsedRows.ids
      : new Set<string>();

  const toggleRow = (id: string): void => {
    const next = new Set(currentCollapsed);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setCollapsedRows({ resultsId, ids: next });
  };

  const onSearchKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.key === 'Enter') {
      event.preventDefault();
      runSearch();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      clearSearch();
    }
  };

  const onFilterKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.key === 'Enter') {
      event.preventDefault();
      runSearch();
    }
  };

  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, [focusRequest]);

  // Focus follows a section the user opens, not one already open when the view appears.
  const sectionsOpen = useRef({ replaceOpen, filtersOpen });
  useEffect(() => {
    const was = sectionsOpen.current;
    sectionsOpen.current = { replaceOpen, filtersOpen };
    if (replaceOpen && !was.replaceOpen) replaceInputRef.current?.focus();
    if (filtersOpen && !was.filtersOpen) includeInputRef.current?.focus();
  }, [replaceOpen, filtersOpen]);

  const sectionTitles = {
    files: formatMessage(messages.filesSection),
    bricks: formatMessage(messages.bricksSection),
  };

  return (
    <div className={styles['search-in-files']}>
      <div className={styles['search-area']}>
        <div className={styles['search-row']}>
          <button
            type="button"
            className={styles['replace-toggle']}
            aria-label={formatMessage(messages.toggleReplace)}
            title={formatMessage(messages.toggleReplace)}
            aria-expanded={replaceOpen}
            onClick={toggleReplace}
          >
            <CaretDownIcon
              aria-hidden="true"
              className={clsx(
                styles['chevron'],
                !replaceOpen && styles['chevron-collapsed'],
              )}
            />
          </button>
          <Field
            inputRef={inputRef}
            value={query}
            placeholder={formatMessage(messages.searchPlaceholder)}
            label={formatMessage(messages.searchLabel)}
            onChange={setQuery}
            onKeyDown={onSearchKeyDown}
            hasError={!!error}
            icon={
              <SearchIcon aria-hidden="true" className={styles['field-icon']} />
            }
          >
            <span className={styles['options']}>
              {OPTION_TOGGLES.map((option) => (
                <OptionToggle
                  key={option.id}
                  text={option.text}
                  label={formatMessage(option.label)}
                  underline={option.id === 'wholeWord'}
                  isOn={options[option.id]}
                  onToggle={(): void => toggleOption(option.id)}
                />
              ))}
            </span>
          </Field>
          <IconButton
            size={ButtonSize.XSmall}
            variant={ButtonVariant.Secondary}
            appearance={ButtonAppearance.LowContrast}
            Icon={FilterIcon}
            label={formatMessage(messages.moreOptions)}
            aria-expanded={filtersOpen}
            onClick={toggleFilters}
          />
        </div>
        {error && (
          <div role="alert" className={styles['field-message']}>
            {error}
          </div>
        )}
        {replaceOpen && (
          <div className={styles['replace-row']}>
            <Field
              inputRef={replaceInputRef}
              value={replaceText}
              placeholder={formatMessage(messages.replacePlaceholder)}
              label={formatMessage(messages.replacePlaceholder)}
              onChange={setReplaceText}
            />
            <Button
              size={ButtonSize.XSmall}
              variant={ButtonVariant.Secondary}
              appearance={ButtonAppearance.LowContrast}
              disabled={!canReplace}
              onClick={replaceAll}
            >
              {formatMessage(messages.replaceAll)}
            </Button>
          </div>
        )}
        {filtersOpen && (
          <div className={styles['filters']}>
            <label className={styles['filter']}>
              <span className={styles['filter-label']}>
                {formatMessage(messages.filesToInclude)}
              </span>
              <Field
                inputRef={includeInputRef}
                value={include}
                placeholder={formatMessage(messages.includePlaceholder)}
                label={formatMessage(messages.filesToInclude)}
                onChange={setInclude}
                onKeyDown={onFilterKeyDown}
              />
            </label>
            <label className={styles['filter']}>
              <span className={styles['filter-label']}>
                {formatMessage(messages.filesToExclude)}
              </span>
              <Field
                value={exclude}
                placeholder={formatMessage(messages.excludePlaceholder)}
                label={formatMessage(messages.filesToExclude)}
                onChange={setExclude}
                onKeyDown={onFilterKeyDown}
              />
            </label>
          </div>
        )}
      </div>
      <div className={styles['progress']}>
        <ProgressBar
          active={isSearching || !!isReplacing}
          classes={{ progressBar: styles['progress-bar'] }}
        />
      </div>
      {summary && (
        <div className={styles['summary']} role="status">
          {summary.results === 0
            ? formatMessage(messages.noResults)
            : formatMessage(messages.summary, {
                results: summary.results,
                files: summary.files,
              })}
        </div>
      )}
      {summary?.truncated && (
        <div className={styles['truncated']}>
          {formatMessage(messages.truncated)}
        </div>
      )}
      <div className={styles['results']}>
        {sections.map((section) => (
          <ResultsSection
            key={section.id}
            section={section}
            title={sectionTitles[section.id]}
            collapsedRows={currentCollapsed}
            toggleRow={toggleRow}
            selectedMatchId={selectedMatchId}
            openMatch={openMatch}
            dismissRow={dismissRow}
            dismissMatch={dismissMatch}
            renderFileIcon={renderFileIcon}
          />
        ))}
      </div>
    </div>
  );
};
