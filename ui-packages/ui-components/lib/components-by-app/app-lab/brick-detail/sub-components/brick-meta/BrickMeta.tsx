import {
  AccountCertification,
  ArduinoLoop,
  OpenInNewTab,
  TechnologyBranch,
  UserProfileOutline,
} from '@cloud-editor-mono/images/assets/icons';
import {
  BrickDetails,
  isBuiltinBrick,
} from '@cloud-editor-mono/infrastructure';
import clsx from 'clsx';
import { FC, Fragment, SVGProps } from 'react';

import { useI18n } from '../../../../../i18n/useI18n';
import { XXSmall, XXXSmall } from '../../../../../typography';
import { messages } from '../../messages';
import styles from './brick-meta.module.scss';

interface BrickMetaItem {
  id: string;
  Icon: FC<SVGProps<SVGSVGElement>>;
  label: string;
  badge?: boolean;
}

export const getBrickMetaItems = (
  brick: BrickDetails | undefined,
  version?: string,
): BrickMetaItem[] => {
  const items: BrickMetaItem[] = [];
  if (brick?.author === 'Arduino' && isBuiltinBrick(brick)) {
    items.push({
      id: 'author',
      Icon: ArduinoLoop,
      label: brick.author,
      badge: true,
    });
  } else if (brick?.author) {
    items.push({ id: 'author', Icon: UserProfileOutline, label: brick.author });
  }
  if (brick && version) {
    items.push({ id: 'version', Icon: TechnologyBranch, label: version });
  }
  if (brick?.license) {
    items.push({
      id: 'license',
      Icon: AccountCertification,
      label: brick.license,
    });
  }
  return items;
};

export interface BrickMetaProps {
  brick?: BrickDetails;
  version?: string;
  // No handler: no Repository link.
  onOpenLink?: (url: string) => void;
}

export const BrickMeta: FC<BrickMetaProps> = ({
  brick,
  version,
  onOpenLink,
}: BrickMetaProps) => {
  const { formatMessage } = useI18n();
  const items = getBrickMetaItems(brick, version);
  const repositoryUrl = onOpenLink ? brick?.repo_url : undefined;

  if (items.length === 0 && !repositoryUrl) {
    return null;
  }

  return (
    <div className={styles['meta']}>
      {items.map(({ id, Icon, label, badge }, index) => (
        <Fragment key={id}>
          {index > 0 && (
            <XXSmall aria-hidden="true" className={styles['separator']}>
              ·
            </XXSmall>
          )}
          {badge ? (
            <span className={clsx(styles['item'], styles['badge'])}>
              <Icon aria-hidden="true" className={styles['badge-icon']} />
              <XXXSmall className={styles['badge-label']}>{label}</XXXSmall>
            </span>
          ) : (
            <span className={styles['item']}>
              <Icon aria-hidden="true" className={styles['icon']} />
              <XXSmall className={styles['label']}>{label}</XXSmall>
            </span>
          )}
        </Fragment>
      ))}
      {repositoryUrl && onOpenLink && (
        <>
          {items.length > 0 && (
            <XXSmall aria-hidden="true" className={styles['separator']}>
              ·
            </XXSmall>
          )}
          <a
            href={repositoryUrl}
            className={styles['link']}
            onClick={(event): void => {
              event.preventDefault();
              onOpenLink(repositoryUrl);
            }}
          >
            <XXSmall semibold className={styles['link-label']}>
              {formatMessage(messages.repositoryLink)}
            </XXSmall>
            <OpenInNewTab aria-hidden="true" className={styles['link-icon']} />
          </a>
        </>
      )}
    </div>
  );
};
