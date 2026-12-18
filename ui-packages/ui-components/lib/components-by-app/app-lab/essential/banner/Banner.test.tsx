import { Stop } from '@cloud-editor-mono/images/assets/icons';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { IntlProvider } from 'react-intl';
import { describe, expect, it, vi } from 'vitest';

import { Banner, BannerAction } from './Banner';

const renderBanner = (actions?: BannerAction[]): void => {
  render(
    <IntlProvider locale="en">
      <Banner
        type="operation"
        title="Creating a release"
        description="You can keep working."
        rows={[{ id: 'a', label: 'Weather forecast' }]}
        actions={actions}
      />
    </IntlProvider>,
  );
};

describe('Banner', () => {
  it('runs an operation action from its menu', async () => {
    const onStop = vi.fn();
    const onHide = vi.fn();
    renderBanner([
      {
        id: 'stop',
        label: 'Stop',
        icon: Stop,
        isDestructive: true,
        onSelect: onStop,
      },
      { id: 'hide', label: 'Hide', onSelect: onHide },
    ]);

    await userEvent.click(screen.getByRole('button', { name: 'More actions' }));
    expect(
      screen.getAllByRole('menuitem').map((item) => item.textContent),
    ).toEqual(['Stop', 'Hide']);
    await userEvent.click(screen.getByRole('menuitem', { name: 'Stop' }));

    expect(onStop).toHaveBeenCalledOnce();
    expect(onHide).not.toHaveBeenCalled();
  });

  it('has no menu without actions', () => {
    renderBanner();

    expect(screen.queryByRole('button', { name: 'More actions' })).toBeNull();
  });
});
