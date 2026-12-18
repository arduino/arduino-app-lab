import { EIImpulse } from '@cloud-editor-mono/infrastructure';
import { MessageDescriptor } from 'react-intl';

import { aiModelsMessages as messages } from './messages';

const OBJECT_TRACKING_BLOCK_TYPES = ['object-tracking', 'sort-object-tracking'];

export const isCompatibleEICategory = (
  brickType: string,
  category: string | undefined,
  impulses: EIImpulse[] | undefined = [],
): boolean => {
  if (!category) {
    return false;
  }

  switch (category.toLocaleLowerCase()) {
    case 'other':
      // Always show empty projects
      // They're included in the "other" category but we still need to check the lack of presence of learningBlocks
      return (
        impulses.length === 0 ||
        impulses.every((i) => i.learnBlocks.length === 0)
      );
    case 'object detection': {
      const hasObjectTracking = impulses.some((i) =>
        (i.postProcessingBlocks ?? []).some((b) =>
          OBJECT_TRACKING_BLOCK_TYPES.includes(b.type),
        ),
      );
      if (brickType === 'arduino:video_object_tracking') {
        return hasObjectTracking;
      }

      return [
        'arduino:object_detection',
        'arduino:video_object_detection',
      ].includes(brickType);
    }
    case 'images': {
      const isVisualAnomaly = !!impulses.find((i) =>
        i.learnBlocks.find((lb) => lb.type === 'keras-visual-anomaly'),
      );
      if (isVisualAnomaly) {
        return brickType === 'arduino:visual_anomaly_detection';
      }

      return [
        'arduino:image_classification',
        'arduino:video_image_classification',
      ].includes(brickType);
    }
    case 'audio':
      return brickType === 'arduino:audio_classification';
    case 'keyword spotting':
      return [
        'arduino:audio_classification',
        'arduino:keyword_spotting',
      ].includes(brickType);
    case 'accelerometer':
      return [
        'arduino:motion_detection',
        'arduino:vibration_anomaly_detection',
      ].includes(brickType);
    default:
      return false;
  }
};

/**
 * The orchestrator surfaces Edge Impulse install failures as low-level, Go-flavoured
 * error strings (e.g. `dial tcp: lookup studio.edgeimpulse.com ...: connection refused`)
 * that are meaningless — and often truncated — for the average user. Classify the ones
 * we can recognise and return the matching i18n message descriptor, falling back to a
 * generic one otherwise.
 *
 * This stays a pure function (no React/i18n context); the caller resolves the returned
 * descriptor with `formatMessage`.
 */
export const getEIModelInstallErrorDescriptor = (
  error: unknown,
): MessageDescriptor => {
  const raw = error instanceof Error ? error.message : String(error ?? '');
  const message = raw.toLowerCase();

  // Network / DNS / connectivity problems reaching Edge Impulse studio.
  const networkHints = [
    'dial tcp',
    'lookup',
    'connection refused',
    'no such host',
    'network is unreachable',
    'no route to host',
    'i/o timeout',
    'context deadline exceeded',
    'eof',
    'tls',
    'certificate',
  ];
  if (networkHints.some((hint) => message.includes(hint))) {
    return messages.eiInstallErrorNetwork;
  }

  // Authentication / authorization problems.
  if (
    message.includes('401') ||
    message.includes('unauthorized') ||
    message.includes('403') ||
    message.includes('forbidden')
  ) {
    return messages.eiInstallErrorAuth;
  }

  // Project / impulse no longer available.
  if (message.includes('404') || message.includes('not found')) {
    return messages.eiInstallErrorNotFound;
  }

  return messages.eiInstallErrorGeneric;
};
