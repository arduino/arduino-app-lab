import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { IntlProvider } from 'react-intl';
import { describe, expect, it, vi } from 'vitest';

import { BrickDownload } from '../../appLabEditSection.type';
import { BrickDownloadToasts } from './BrickDownloadToasts';

const MIB = 1024 * 1024;
const brick = {
  id: 'greenlab:plant_moisture_alerts',
  name: 'Plant moisture alerts',
  version: '0.4.0',
  author: 'GreenLab',
};

const renderToasts = (
  downloads: BrickDownload[],
): { onStop: ReturnType<typeof vi.fn> } => {
  const onStop = vi.fn();
  render(
    <IntlProvider locale="en">
      <BrickDownloadToasts downloads={downloads} onStop={onStop} />
    </IntlProvider>,
  );
  return { onStop };
};

describe('BrickDownloadToasts', () => {
  it('shows the Brick, the sizes and the percentage', () => {
    renderToasts([
      {
        brick,
        progress: { receivedBytes: 504 * MIB, totalBytes: 840 * MIB },
      },
    ]);

    expect(
      screen.getByText('Downloading Plant moisture alerts 0.4.0'),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        'Downloading 0.4.0 · 504 MB of 840 MB. You can keep working.',
      ),
    ).toBeInTheDocument();
    expect(screen.getByText('Downloading…')).toBeInTheDocument();
    expect(screen.getByText('60%')).toBeInTheDocument();
  });

  it('names no version for a Brick with no versions', () => {
    renderToasts([
      {
        brick: { ...brick, version: '' },
        progress: { receivedBytes: 504 * MIB, totalBytes: 840 * MIB },
      },
    ]);

    expect(
      screen.getByText('Downloading Plant moisture alerts'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('504 MB of 840 MB. You can keep working.'),
    ).toBeInTheDocument();
  });

  it('shows the received size in the unit of the total', () => {
    renderToasts([
      { brick, progress: { receivedBytes: 0, totalBytes: 452 * MIB } },
    ]);

    expect(
      screen.getByText(
        'Downloading 0.4.0 · 0 MB of 452 MB. You can keep working.',
      ),
    ).toBeInTheDocument();
  });

  it('shows no sizes and no percentage before the first progress report', () => {
    renderToasts([{ brick }]);

    expect(
      screen.getByText('Downloading 0.4.0. You can keep working.'),
    ).toBeInTheDocument();
    expect(screen.queryByText(/%$/)).not.toBeInTheDocument();
  });

  it('stops the download from the menu', async () => {
    const { onStop } = renderToasts([{ brick }]);

    await userEvent.click(screen.getByRole('button'));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Stop' }));

    expect(onStop).toHaveBeenCalledWith(brick.id);
  });

  it('renders nothing with no download', () => {
    const { container } = render(
      <IntlProvider locale="en">
        <BrickDownloadToasts downloads={[]} onStop={vi.fn()} />
      </IntlProvider>,
    );

    expect(container).toBeEmptyDOMElement();
  });
});
