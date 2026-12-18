import {
  AppLabInfo,
  OpenInNewTab,
} from '@cloud-editor-mono/images/assets/icons';
import { ReactElement, useState } from 'react';
import { DialogTrigger, Pressable } from 'react-aria-components';

import { useI18n } from '../../../../../../i18n/useI18n';
import { Link } from '../../../../../../typography/Link';
import { formatBytes } from '../../../../../../utils';
import {
  AiModelProps,
  EDGE_IMPULSE_SOURCE,
} from '../../../../ai-model/AiModel.type';
import {
  allowedMetadataTags,
  getAiModelPageUrl,
  getModelDisplayName,
  isEdgeImpulseModel,
} from '../../../../ai-model/helpers';
import {
  Badge,
  BadgeSize,
  BadgeStyle,
  BadgeVariant,
} from '../../../../essential/badge';
import {
  ButtonAppearance,
  ButtonSize,
  ButtonVariant,
} from '../../../../essential/button';
import { IconButton } from '../../../../essential/icon-button';
import {
  PopoverPanel,
  PopoverPanelDescription,
} from '../../../../popover-panel';
import styles from './ai-models-table.module.scss';
import {
  getAccelerationLabel,
  getModelPageLabel,
} from './aiModelInformation.helpers';
import { messages } from './messages';

interface AiModelInformationProps
  extends Pick<AiModelProps, 'model' | 'openModelPage'> {
  selectedImpulseId?: string;
  isInUse?: boolean;
}

export function AiModelInformation({
  model,
  selectedImpulseId,
  openModelPage,
  isInUse,
}: AiModelInformationProps): ReactElement {
  const { formatMessage } = useI18n();
  const [isOpen, setIsOpen] = useState(false);
  const displayName = getModelDisplayName(model);
  const label = formatMessage(messages.modelCard, {
    model: displayName.title || '—',
  });
  const modelPage = getAiModelPageUrl(model, selectedImpulseId);
  const canOpenModelPage =
    modelPage !== undefined && openModelPage !== undefined;

  const handleOpenModelPage = (): void => {
    if (isEdgeImpulseModel(model)) {
      openModelPage?.(model.edgeImpulseProps.projectId, selectedImpulseId);
      return;
    }

    openModelPage?.(model.id);
  };

  return (
    <DialogTrigger isOpen={isOpen} onOpenChange={setIsOpen}>
      <Pressable>
        <IconButton
          Icon={AppLabInfo}
          label={label}
          tooltip={formatMessage(messages.modelCardTooltip)}
          variant={ButtonVariant.Tertiary}
          appearance={ButtonAppearance.Action}
          size={ButtonSize.XSmall}
          classes={{ button: styles['information-trigger'] }}
          hideTooltip={isOpen}
        />
      </Pressable>
      <PopoverPanel
        title={model.name}
        status={
          isInUse && (
            <Badge
              size={BadgeSize.Small}
              style={BadgeStyle.Light}
              variant={BadgeVariant.Accent}
            >
              {formatMessage(messages.inUse)}
            </Badge>
          )
        }
        aria-label={label}
        placement="end"
        offset={8}
        isOpen={isOpen}
        onOpenChange={setIsOpen}
      >
        <div className={styles['information-content']}>
          <AiModelInformationContent
            model={model}
            selectedImpulseId={selectedImpulseId}
          />
          {canOpenModelPage && (
            <div className={styles['information-actions']}>
              <Link
                href={modelPage}
                rel="noreferrer"
                flavour={styles['information-link']}
                onClick={(event): void => {
                  event.preventDefault();
                  handleOpenModelPage();
                }}
              >
                {formatMessage(getModelPageLabel(modelPage))}
                <OpenInNewTab aria-hidden="true" focusable="false" />
              </Link>
            </div>
          )}
        </div>
      </PopoverPanel>
    </DialogTrigger>
  );
}

function AiModelInformationContent({
  model,
  selectedImpulseId,
}: Pick<AiModelInformationProps, 'model' | 'selectedImpulseId'>): ReactElement {
  const { description, source, metadata, size } = model;
  const {
    'image-resolution': imageResolution,
    hw_acceleration_backend: accelerationBackend,
    runtime,
    publisher,
  } = metadata;
  const { formatMessage } = useI18n();
  const modelSource = source
    ? allowedMetadataTags.source.formatFn(source)
    : undefined;
  const isEdgeImpulse =
    source === EDGE_IMPULSE_SOURCE || isEdgeImpulseModel(model);
  const hasModelSize =
    !isEdgeImpulse && size != null && Number.isFinite(size) && size > 0;
  const modelSize = hasModelSize ? formatBytes(size) : undefined;
  const impulses = model.edgeImpulseProps?.impulses ?? [];
  // With a single impulse there is nothing to choose, so the field adds nothing.
  const impulseName =
    impulses.length > 1
      ? impulses.find(({ id }) => id === selectedImpulseId)?.name
      : undefined;
  const accelerationLabel = accelerationBackend
    ? getAccelerationLabel(accelerationBackend)
    : undefined;
  const acceleration = accelerationLabel
    ? formatMessage(accelerationLabel)
    : accelerationBackend;
  const fields = [
    { label: messages.source, value: modelSource },
    { label: messages.runtime, value: runtime },
    { label: messages.publisher, value: publisher },
    { label: messages.impulseLabel, value: impulseName },
    { label: messages.imageResolution, value: imageResolution },
    { label: messages.size, value: modelSize },
    { label: messages.acceleration, value: acceleration },
  ].filter(({ value }) => Boolean(value?.trim()));

  return (
    <div className={styles['information']}>
      {description.trim() && (
        <PopoverPanelDescription label={formatMessage(messages.description)}>
          {description}
        </PopoverPanelDescription>
      )}
      {fields.length > 0 && (
        <dl>
          {fields.map(({ label, value }) => (
            <div key={label.id}>
              <dt>{formatMessage(label)}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}
