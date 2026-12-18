import {
  MediaCamera,
  MediaDisplay,
} from '@cloud-editor-mono/images/assets/icons';
import { ReactElement, useCallback, useMemo } from 'react';

import { useI18n, XXSmall } from '../../../shared';
import { Select } from '../../essential/select';
import { Info } from '../../settings-section/subcomponents/Info';
import { Row } from '../../settings-section/subcomponents/Row';
import { boardExtensionsMessages } from '../messages';
import styles from '../settings.module.scss';
import { HwListDevice, HwStatus } from '../settings.type';

export interface CarrierOptionProps {
  carrierName: string;
  device: HwListDevice;
  status: HwStatus;
  onChange: (carrierName: string, device: string, option: string) => void;
}

export const CarrierOption = ({
  carrierName,
  device,
  status,
  onChange,
}: CarrierOptionProps): ReactElement => {
  const { formatMessage } = useI18n();

  const name = useMemo(() => {
    // Adds a space before trailing digits, e.g. "camera0" -> "camera 0".
    return device.name.replace(/([a-zA-Z])(\d)/, '$1 $2');
  }, [device.name]);

  const icon = useMemo(() => {
    switch (device.deviceType) {
      case 'camera':
        return <MediaCamera />;
      case 'display':
        return <MediaDisplay />;
      default:
        return null;
    }
  }, [device.deviceType]);

  const value = useMemo(() => {
    return (
      status.mounts
        .find((carrier) => carrier.name === carrierName)
        ?.nextDevices.find((deviceItem) => deviceItem.device === device.name)
        ?.option ?? 'none'
    );
  }, [status.mounts, device.name, carrierName]);

  const renderLabel = useCallback(
    (option: string) => {
      return option === 'none'
        ? formatMessage(boardExtensionsMessages.carrierTypeNoOption, {
            type: device.deviceType,
          })
        : option;
    },
    [device.deviceType, formatMessage],
  );

  return (
    <Row
      classes={{ value: styles['carrier-value'] }}
      label={
        <div className={styles['carrier-label']}>
          {icon}
          <XXSmall>{name}</XXSmall>
        </div>
      }
    >
      <Select
        aria-label={name}
        size="small"
        className={styles['select']}
        items={device.options.map((option) => ({
          id: option,
          label: renderLabel(option),
        }))}
        value={value}
        onChange={(key): void =>
          onChange(carrierName, device.name, key as string)
        }
      />
      {device.deviceType === 'display' && value !== 'none' && (
        <Info>{formatMessage(boardExtensionsMessages.carrierTooltip)}</Info>
      )}
    </Row>
  );
};
