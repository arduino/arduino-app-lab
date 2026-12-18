import { MediaStop } from '@cloud-editor-mono/images/assets/icons';
import { ReactElement } from 'react';

import { useI18n } from '../../../../../i18n/useI18n';
import { formatBytes } from '../../../../../utils';
import { Banner } from '../../../essential/banner/Banner';
import { BrickDownload } from '../../appLabEditSection.type';
import { messages } from '../../messages';
import styles from './brick-download-toasts.module.scss';

const SIZE_UNITS = ['KB', 'MB', 'GB', 'TB'];

// Formats received in the unit formatBytes picks for total: "0 MB of 452 MB",
// not "0 bytes of 452 MB".
const formatReceived = (received: number, total: number): string => {
  const exponent = Math.min(
    SIZE_UNITS.length,
    Math.max(1, Math.floor(Math.log(total) / Math.log(1024))),
  );
  const value = received / Math.pow(1024, exponent);
  return `${parseFloat(value.toFixed(1))} ${SIZE_UNITS[exponent - 1]}`;
};

interface BrickDownloadToastsProps {
  downloads: BrickDownload[];
  onStop: (brickId: string) => void;
}

export function BrickDownloadToasts({
  downloads,
  onStop,
}: BrickDownloadToastsProps): ReactElement | null {
  const { formatMessage } = useI18n();
  if (downloads.length === 0) {
    return null;
  }
  return (
    <div className={styles['stack']}>
      {downloads.map(({ brick, progress }) => {
        const hasSize = !!progress && progress.totalBytes > 0;
        const { version } = brick;
        const sizes = hasSize
          ? {
              received: formatReceived(
                progress.receivedBytes,
                progress.totalBytes,
              ),
              total: formatBytes(progress.totalBytes),
            }
          : undefined;
        let description: string;
        if (version) {
          description = sizes
            ? formatMessage(messages.brickDownloadDescription, {
                version,
                ...sizes,
              })
            : formatMessage(messages.brickDownloadDescriptionNoSize, {
                version,
              });
        } else {
          description = sizes
            ? formatMessage(messages.brickDownloadDescriptionNoVersion, sizes)
            : formatMessage(messages.brickDownloadDescriptionNoVersionNoSize);
        }
        const title = version
          ? formatMessage(messages.brickDownloadTitle, {
              brickName: brick.name,
              version,
            })
          : formatMessage(messages.brickDownloadTitleNoVersion, {
              brickName: brick.name,
            });
        const progressPercent = hasSize
          ? Math.min(
              100,
              Math.round((progress.receivedBytes / progress.totalBytes) * 100),
            )
          : undefined;
        return (
          <Banner
            key={brick.id}
            type="operation"
            className={styles['toast']}
            title={title}
            description={description}
            rows={[
              {
                id: brick.id,
                label: formatMessage(messages.brickDownloadProgress),
                progress: progressPercent,
              },
            ]}
            actions={[
              {
                id: 'stop',
                label: formatMessage(messages.brickDownloadStop),
                icon: MediaStop,
                onSelect: (): void => onStop(brick.id),
              },
            ]}
          />
        );
      })}
    </div>
  );
}
