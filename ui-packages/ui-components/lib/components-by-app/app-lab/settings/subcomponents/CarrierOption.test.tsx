import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { IntlProvider } from 'react-intl';
import { describe, expect, it, vi } from 'vitest';

import { HwListDevice, HwStatus } from '../settings.type';
import { CarrierOption } from './CarrierOption';

const device: HwListDevice = {
  name: 'camera0',
  deviceType: 'camera',
  options: ['none', 'imx219'],
  osSupport: true,
};

const status: HwStatus = {
  mounts: [
    {
      name: 'carrier',
      kind: 'carrier',
      currentEnabled: true,
      nextEnabled: true,
      currentDevices: [],
      nextDevices: [
        { device: 'camera0', option: 'imx219', deviceType: 'camera' },
      ],
    },
  ],
};

describe('CarrierOption', () => {
  it('shows the configured option and picks another one', async () => {
    const onChange = vi.fn();
    render(
      <IntlProvider locale="en">
        <CarrierOption
          carrierName="carrier"
          device={device}
          status={status}
          onChange={onChange}
        />
      </IntlProvider>,
    );
    const field = screen.getByRole('button', { name: /camera 0/ });

    expect(field).toHaveTextContent('imx219');
    await userEvent.click(field);
    await userEvent.click(screen.getAllByRole('option')[0]);

    expect(onChange).toHaveBeenCalledWith('carrier', 'camera0', 'none');
  });
});
