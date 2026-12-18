import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ComponentProps } from 'react';
import { IntlProvider } from 'react-intl';
import { describe, expect, it, vi } from 'vitest';

import styles from '../../../../brick-item/brick-item.module.scss';
import type { AppBrickVersionInfo } from '../../../appLabEditSection.type';
import { BricksGroup } from './BricksGroup';

type Props = ComponentProps<typeof BricksGroup>;

const BRICK = { id: 'acme:camera', name: 'Camera', author: 'Acme' };

const renderGroup = (appVersion: AppBrickVersionInfo): void => {
  const state = {
    appBricks: [BRICK],
    bricks: [BRICK],
    appBrickVersions: { [BRICK.id]: appVersion },
    boardName: 'Kitchen board',
    setSelectedFile: vi.fn(),
  } as unknown as Props['state'];
  const brickActions = {
    openBricksPanel: vi.fn(),
    openDeleteAppBrickDialog: vi.fn(),
    openRenameAppBrickDialog: vi.fn(),
  } as unknown as Props['brickActions'];
  render(
    <IntlProvider locale="en">
      <BricksGroup
        state={state}
        isReadOnly={false}
        brickActions={brickActions}
        collapsedGroups={{ bricks: false } as Props['collapsedGroups']}
        onToggleGroup={vi.fn()}
      />
    </IntlProvider>,
  );
};

const row = (): HTMLElement =>
  screen.getByRole('button', { name: /Camera/, hidden: true });

describe('BricksGroup', () => {
  it('turns a Brick orange when the author removed the version the App uses', async () => {
    renderGroup({ version: '0.3.1', isInstalled: true, isOrphan: true });

    expect(row()).toHaveClass(styles['version-not-installed']);
    await userEvent.hover(screen.getByText('Camera'));
    expect(
      await screen.findByText('The author removed version 0.3.1'),
    ).toBeInTheDocument();
  });

  it('turns a Brick orange when the version the App uses is not on the board', async () => {
    renderGroup({ version: '0.3.1', isInstalled: false });

    expect(row()).toHaveClass(styles['version-not-installed']);
    await userEvent.hover(screen.getByText('Camera'));
    expect(
      await screen.findByText('Version 0.3.1 isn’t installed on Kitchen board'),
    ).toBeInTheDocument();
  });

  it('shows no warning for an installed version its author still releases', () => {
    renderGroup({ version: '0.3.1', isInstalled: true, isOrphan: false });

    expect(row()).not.toHaveClass(styles['version-not-installed']);
  });
});
