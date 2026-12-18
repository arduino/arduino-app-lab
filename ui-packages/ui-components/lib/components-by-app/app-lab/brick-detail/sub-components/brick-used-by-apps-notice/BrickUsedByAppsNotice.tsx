import { AppReference } from '@cloud-editor-mono/infrastructure';
import { useContext } from 'react';
import { IntlContext } from 'react-intl';

import { useI18n } from '../../../../../i18n/useI18n';
import { messages } from '../../messages';
import { BrickWarningNotice } from '../brick-warning-notice/BrickWarningNotice';

interface BrickUsedByAppsNoticeProps {
  apps: AppReference[];
}

export const BrickUsedByAppsNotice: React.FC<BrickUsedByAppsNoticeProps> = ({
  apps,
}: BrickUsedByAppsNoticeProps) => {
  const { formatMessage } = useI18n();
  const locale = useContext(IntlContext)?.locale ?? 'en';
  const names = apps.flatMap((app) => (app.name ? [app.name] : []));

  if (names.length === 0) {
    return null;
  }

  // Older WebKit has no Intl.ListFormat, and calling it there throws.
  const appList =
    'ListFormat' in Intl
      ? new Intl.ListFormat(locale, { type: 'conjunction' }).format(names)
      : names.join(', ');

  return (
    <BrickWarningNotice
      text={formatMessage(messages.usedByAppsNotice, {
        apps: appList,
        count: names.length,
      })}
    />
  );
};
