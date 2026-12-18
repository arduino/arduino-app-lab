import {
  ArduinoLoop,
  OpenInNewTab,
} from '@cloud-editor-mono/images/assets/icons';
import { ReactElement } from 'react';

import { useI18n } from '../../../../../../../i18n/useI18n';
import { XXXSmall } from '../../../../../../../typography';
import { messages } from '../../../../messages';
import styles from '../editor-sketch-libraries-panel.module.scss';

interface SketchLibraryMetaProps {
  author?: string;
  website?: string;
  onOpenLink: (url: string) => void;
}

export function SketchLibraryMeta({
  author,
  website,
  onOpenLink,
}: SketchLibraryMetaProps): ReactElement {
  const { formatMessage } = useI18n();
  const isArduinoAuthor = author === 'Arduino';
  const showMetaSeparator = !!author && !!website;
  return (
    <div className={styles['library-meta']}>
      {author && (
        <XXXSmall className={styles['truncate']}>
          {isArduinoAuthor && (
            <ArduinoLoop aria-hidden="true" className={styles['author-icon']} />
          )}
          {formatMessage(messages.libraryAuthor, { author })}
        </XXXSmall>
      )}
      {showMetaSeparator && <span aria-hidden="true">·</span>}
      {website && (
        <a
          href={website}
          onClick={(event): void => {
            event.preventDefault();
            onOpenLink(website);
          }}
        >
          {formatMessage(messages.libraryMoreInfo)}
          <OpenInNewTab aria-hidden="true" />
        </a>
      )}
    </div>
  );
}
