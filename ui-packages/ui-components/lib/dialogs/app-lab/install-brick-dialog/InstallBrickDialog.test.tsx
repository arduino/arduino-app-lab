import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { IntlProvider } from 'react-intl';
import { describe, expect, it, vi } from 'vitest';

import {
  InstallBrickDialog,
  InstallBrickDialogBrick,
} from './InstallBrickDialog';

const brick: InstallBrickDialogBrick = {
  id: 'greenlab:plant_moisture_alerts',
  name: 'Plant moisture alerts',
  version: '0.4.0',
  author: 'GreenLab',
  license: 'Apache 2.0',
};

const renderDialog = (
  overrides: Partial<InstallBrickDialogBrick> = {},
  onOpenRegistryReadme?: () => void,
): {
  onOpenChange: ReturnType<typeof vi.fn>;
  confirmAction: ReturnType<typeof vi.fn>;
} => {
  const onOpenChange = vi.fn();
  const confirmAction = vi.fn();
  render(
    <IntlProvider locale="en">
      <InstallBrickDialog
        logic={(): ReturnType<
          Parameters<typeof InstallBrickDialog>[0]['logic']
        > => ({
          brick: { ...brick, ...overrides },
          open: true,
          onOpenChange,
          confirmAction,
          onOpenRegistryReadme,
        })}
      />
    </IntlProvider>,
  );
  return { onOpenChange, confirmAction };
};

describe('InstallBrickDialog', () => {
  it('shows the Brick, its author and license, and the Community texts', () => {
    renderDialog();

    expect(
      screen.getByRole('heading', { name: /Plant moisture alerts 0\.4\.0/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        (_, node) => node?.textContent === 'by GreenLab · License: Apache 2.0',
      ),
    ).toBeInTheDocument();
    expect(screen.getByText('GreenLab').tagName).toBe('STRONG');
    expect(screen.getByText('Community')).toBeInTheDocument();
    expect(
      screen.getByText(/This Brick isn’t on your board yet/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /This Brick is provided and maintained by a third party, not Arduino/,
      ),
    ).toBeInTheDocument();
  });

  it('shows the Registry README name as text until the host gives it a target', () => {
    renderDialog();

    expect(
      screen.getByText(/Arduino Brick Registry README/),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Arduino Brick Registry README' }),
    ).not.toBeInTheDocument();
  });

  it('links the Registry README in the info text and calls onOpenRegistryReadme', async () => {
    const onOpenRegistryReadme = vi.fn();
    const { confirmAction } = renderDialog({}, onOpenRegistryReadme);

    await userEvent.click(
      screen.getByRole('button', { name: 'Arduino Brick Registry README' }),
    );

    expect(onOpenRegistryReadme).toHaveBeenCalledOnce();
    expect(confirmAction).not.toHaveBeenCalled();
  });

  it('leaves the license out when it is unknown', () => {
    renderDialog({ license: undefined });

    expect(
      screen.getByText((_, node) => node?.textContent === 'by GreenLab'),
    ).toBeInTheDocument();
    expect(screen.queryByText(/License/)).not.toBeInTheDocument();
  });

  it('closes on Cancel and installs nothing', async () => {
    const { onOpenChange, confirmAction } = renderDialog();

    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(confirmAction).not.toHaveBeenCalled();
  });

  it('closes and starts the install on Install', async () => {
    const { onOpenChange, confirmAction } = renderDialog();

    await userEvent.click(screen.getByRole('button', { name: 'Install' }));

    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(confirmAction).toHaveBeenCalledWith(brick);
  });

  it('has no close button: the header in the design has none', () => {
    renderDialog();

    expect(
      screen
        .getAllByRole('button')
        .filter((button) => button.getAttribute('slot') === 'close'),
    ).toEqual([]);
  });
});
