import { MessageDescriptor } from 'react-intl';

import { messages as modelMessages } from '../../../../ai-model/messages';
import { messages } from './messages';

const MODEL_PAGE_LABELS = new Map<string, MessageDescriptor>([
  ['studio.edgeimpulse.com', messages.openInEdgeImpulse],
  ['huggingface.co', messages.openOnHuggingFace],
  ['aihub.qualcomm.com', messages.openOnQualcommAiHub],
  ['github.com', messages.openOnGitHub],
]);

// Keys are the board's `hw_acceleration_backend` values.
const ACCELERATION_LABELS = new Map<string, MessageDescriptor>([
  ['qnn', messages.accelerationNpu],
]);

export function getAccelerationLabel(
  backend: string,
): MessageDescriptor | undefined {
  return ACCELERATION_LABELS.get(backend.trim().toLowerCase());
}

export function getModelPageLabel(url: string): MessageDescriptor {
  const { hostname, pathname, hash } = new URL(url);
  const host = hostname.replace(/^www\./, '');
  const isGitHubReadme =
    host === 'github.com' &&
    (/\/readme(?:\.[^/]+)?$/i.test(pathname) ||
      hash.toLowerCase() === '#readme');
  if (isGitHubReadme) return messages.openReadmeOnGitHub;

  return MODEL_PAGE_LABELS.get(host) || modelMessages.modelCard;
}
