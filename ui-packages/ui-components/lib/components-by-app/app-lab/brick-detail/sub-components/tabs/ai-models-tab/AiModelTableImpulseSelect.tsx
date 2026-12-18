import { Key, ReactElement, ReactNode } from 'react';

import { useI18n } from '../../../../../../i18n/useI18n';
import { AiModelImpulse } from '../../../../ai-model/AiModel.type';
import { Select, SelectItem } from '../../../../essential/select';
import styles from './ai-models-table.module.scss';
import { messages } from './messages';

interface AiModelTableImpulseSelectProps {
  modelName: string;
  impulses: AiModelImpulse[];
  selectedImpulse?: AiModelImpulse;
  isDisabled?: boolean;
  onChange: (impulseId: Key) => void;
}

export function AiModelTableImpulseSelect({
  modelName,
  impulses,
  selectedImpulse,
  isDisabled,
  onChange,
}: AiModelTableImpulseSelectProps): ReactElement {
  const { formatMessage } = useI18n();
  const items = impulses.map(({ id, name }) => ({ id, label: name }));
  const notInstalledIds = new Set(
    impulses.filter(({ isInstalled }) => !isInstalled).map(({ id }) => id),
  );

  const renderLabel = (item: SelectItem): ReactNode => (
    <>
      {item.label}
      {notInstalledIds.has(item.id) && (
        <span className={styles['download-needed']}>
          {formatMessage(messages.downloadNeeded)}
        </span>
      )}
    </>
  );

  return (
    <Select
      aria-label={formatMessage(messages.impulse, { model: modelName })}
      className={styles['impulse-select']}
      size="small"
      surface="below-1"
      items={items}
      value={selectedImpulse?.id ?? null}
      renderValue={(): string => selectedImpulse?.name || '—'}
      renderLabel={renderLabel}
      isDisabled={isDisabled}
      onChange={(impulseId): void => {
        if (impulseId !== null) {
          onChange(impulseId);
        }
      }}
    />
  );
}
