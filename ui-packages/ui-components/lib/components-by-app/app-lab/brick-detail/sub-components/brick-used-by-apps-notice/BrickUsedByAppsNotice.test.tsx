import { render, screen } from '@testing-library/react';
import { IntlProvider } from 'react-intl';
import { describe, expect, it } from 'vitest';

import { BrickUsedByAppsNotice } from './BrickUsedByAppsNotice';

const renderNotice = (
  apps: Parameters<typeof BrickUsedByAppsNotice>[0]['apps'],
): void => {
  render(
    <IntlProvider locale="en">
      <BrickUsedByAppsNotice apps={apps} />
    </IntlProvider>,
  );
};

describe('BrickUsedByAppsNotice', () => {
  it('names every App that uses the Brick', () => {
    renderNotice([
      { id: 'a1', name: 'Plant monitor' },
      { id: 'a2', name: 'Snack Sorter' },
    ]);

    expect(screen.getByRole('status')).toHaveTextContent(
      'Plant monitor and Snack Sorter still use this Brick. Install it to run them.',
    );
  });

  it('uses the singular for one App', () => {
    renderNotice([{ id: 'a1', name: 'Plant monitor' }]);

    expect(screen.getByRole('status')).toHaveTextContent(
      'Plant monitor still uses this Brick. Install it to run it.',
    );
  });

  it('joins the names with commas where the runtime has no list formatter', () => {
    const listFormat = Intl.ListFormat;
    Reflect.deleteProperty(Intl, 'ListFormat');
    try {
      renderNotice([
        { id: 'a1', name: 'Plant monitor' },
        { id: 'a2', name: 'Snack Sorter' },
      ]);

      expect(screen.getByRole('status')).toHaveTextContent(
        'Plant monitor, Snack Sorter still use this Brick. Install it to run them.',
      );
    } finally {
      Object.defineProperty(Intl, 'ListFormat', {
        value: listFormat,
        configurable: true,
        writable: true,
      });
    }
  });

  it('shows nothing when no App has a name', () => {
    renderNotice([{ id: 'a1' }]);

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
});
