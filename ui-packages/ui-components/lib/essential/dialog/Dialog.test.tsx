import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import Dialog from './Dialog';

describe('Dialog', () => {
  it('renders its children in a portal outside the app element', () => {
    const { container } = render(
      <div id="app-root">
        <Dialog
          appDomElementId="app-root"
          reactModalProps={{ isOpen: true, ariaHideApp: false }}
          setIsOpen={(): void => undefined}
        >
          <p>dialog body</p>
        </Dialog>
      </div>,
    );

    const body = screen.getByText('dialog body');

    expect(body).toBeInTheDocument();
    expect(container.contains(body)).toBe(false);
  });

  it('renders nothing while closed', () => {
    render(
      <div id="app-root">
        <Dialog
          appDomElementId="app-root"
          reactModalProps={{ isOpen: false, ariaHideApp: false }}
          setIsOpen={(): void => undefined}
        >
          <p>dialog body</p>
        </Dialog>
      </div>,
    );

    expect(screen.queryByText('dialog body')).not.toBeInTheDocument();
  });
});
