import { ComponentType, ReactElement, ReactNode, SVGProps } from 'react';

import { useI18n } from '../../../../../i18n/useI18n';
import { Skeleton } from '../../../../../skeleton';
import { XXSmall } from '../../../../../typography';
import { Button, ButtonSize, ButtonVariant } from '../../../essential/button';
import {
  ListSearchBar,
  ListSearchBarProps,
  ListSearchEmpty,
} from '../../../list-search-bar';
import { messages } from '../../messages';
import styles from './editor-catalogue.module.scss';

interface EditorCatalogueProps {
  label: string;
  searchBarProps: ListSearchBarProps;
  query: string;
  isPending: boolean;
  // A catalogue whose host reports errors elsewhere, such as in a snackbar,
  // passes none of the three: it keeps its rows, or shows its empty state.
  isError?: boolean;
  retry?: () => void;
  errorMessage?: string;
  hasResults: boolean;
  loadingLabel: string;
  loadingContent: ReactNode;
  // Replaces the shared no-match text when a catalogue has its own design.
  emptyContent?: ReactElement;
  footer?: ReactNode;
  children: ReactNode;
}

export function EditorCatalogue({
  label,
  searchBarProps,
  footer,
  ...contentProps
}: EditorCatalogueProps): ReactElement {
  return (
    <section className={styles['panel']} aria-label={label}>
      <div className={styles['search']}>
        <ListSearchBar {...searchBarProps} />
      </div>
      <div className={styles['content']}>
        <CatalogueContent {...contentProps} label={label} />
      </div>
      {footer}
    </section>
  );
}

function CatalogueContent({
  label,
  query,
  isPending,
  isError = false,
  retry,
  hasResults,
  loadingLabel,
  loadingContent,
  errorMessage,
  emptyContent,
  children,
}: Omit<EditorCatalogueProps, 'searchBarProps' | 'footer'>): ReactElement {
  const { formatMessage } = useI18n();
  if (isPending) {
    return (
      <div role="status" aria-label={loadingLabel} className={styles['state']}>
        {loadingContent}
      </div>
    );
  }
  if (isError && errorMessage) {
    return (
      <div role="alert" className={styles['state']}>
        <XXSmall>{errorMessage}</XXSmall>
        <Button
          variant={ButtonVariant.Secondary}
          size={ButtonSize.XSmall}
          onClick={retry}
        >
          {formatMessage(messages.retryCatalogue)}
        </Button>
      </div>
    );
  }
  if (!hasResults) {
    return emptyContent ?? <ListSearchEmpty items={label} query={query} />;
  }
  return <>{children}</>;
}

interface EditorCatalogueEmptyProps {
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  children: ReactNode;
}

// A catalogue's empty state: an icon above one line of text. Each catalogue
// passes its own icon and text.
export function EditorCatalogueEmpty({
  icon: Icon,
  children,
}: EditorCatalogueEmptyProps): ReactElement {
  return (
    <div role="status" className={styles['catalogue-empty']}>
      <Icon aria-hidden="true" />
      <XXSmall semibold>{children}</XXSmall>
    </div>
  );
}

interface EditorCatalogueSectionProps {
  title: string;
  className?: string;
  children: ReactNode;
}

export function EditorCatalogueSection({
  title,
  className,
  children,
}: EditorCatalogueSectionProps): ReactElement {
  return (
    <section className={className}>
      <h3 className={styles['section-title']}>
        <XXSmall semibold>{title}</XXSmall>
      </h3>
      {children}
    </section>
  );
}

const CATALOGUE_SKELETON_ROWS = 5;

// Placeholders for a catalogue row's name, description and meta line while
// results load from the backend.
export function EditorCatalogueSkeleton({
  rows = CATALOGUE_SKELETON_ROWS,
}: {
  rows?: number;
}): ReactElement {
  return (
    <div aria-hidden="true" className={styles['catalogue-skeletons']}>
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className={styles['catalogue-skeleton']}>
          <span className={styles['skeleton-name']}>
            <Skeleton variant="rounded" />
          </span>
          <span className={styles['skeleton-description']}>
            <Skeleton variant="rounded" />
          </span>
          <span className={styles['skeleton-meta']}>
            <Skeleton variant="rounded" />
          </span>
        </div>
      ))}
    </div>
  );
}
