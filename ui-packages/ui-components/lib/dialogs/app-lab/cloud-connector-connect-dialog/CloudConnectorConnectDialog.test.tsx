import {
  CLOUD_CONNECTOR_PRIVATE_ORGANIZATION_ID,
  CloudConnectorOrganization,
} from '@cloud-editor-mono/infrastructure';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { IntlProvider } from 'react-intl';
import { describe, expect, it, vi } from 'vitest';

// Browser APIs jsdom lacks: the app-lab barrel this dialog imports from also
// pulls in the serial monitor, which constructs a web worker at import time,
// and the modal's scrollable body observes its parent.
vi.hoisted(() => {
  const noop = (): void => undefined;

  globalThis.Worker = class {
    addEventListener = noop;
    postMessage = noop;
    terminate = noop;
  } as unknown as typeof Worker;

  globalThis.ResizeObserver = class {
    observe = noop;
    unobserve = noop;
    disconnect = noop;
  } as unknown as typeof ResizeObserver;
});

import {
  CloudConnectorConnectDialog,
  CloudConnectorConnectDialogLogic,
} from './CloudConnectorConnectDialog';

const privateSpace: CloudConnectorOrganization = {
  id: CLOUD_CONNECTOR_PRIVATE_ORGANIZATION_ID,
  logo: undefined,
  name: 'My Cloud',
  space: 'My Cloud',
  type: 'Private space',
};

const teamSpace: CloudConnectorOrganization = {
  id: 'f3a1c2d4',
  logo: undefined,
  name: 'Robot Lab',
  space: 'pro',
  type: 'Organization',
};

const renderDialog = (
  overrides: Partial<ReturnType<CloudConnectorConnectDialogLogic>> = {},
): void => {
  const state: ReturnType<CloudConnectorConnectDialogLogic> = {
    open: true,
    isConnected: true,
    loggedIn: true,
    organizations: [privateSpace],
    connect: vi.fn(),
    login: vi.fn(),
    confirmAction: vi.fn(),
    onOpenChange: vi.fn(),
    ...overrides,
  };
  render(
    <IntlProvider locale="en">
      <CloudConnectorConnectDialog logic={(): typeof state => state} />
    </IntlProvider>,
  );
};

const renderSpaceSelector = (
  overrides: Partial<ReturnType<CloudConnectorConnectDialogLogic>> = {},
): void => {
  renderDialog(overrides);
  fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
};

const selectedAvatar = (name: string): string | null =>
  screen.getByRole('img', { name }).textContent;

describe('CloudConnectorConnectDialog organization picker', () => {
  it('picks the organization to connect', async () => {
    const confirmAction = vi.fn(() => Promise.resolve());
    renderDialog({
      organizations: [privateSpace, teamSpace],
      confirmAction,
    });

    await userEvent.click(screen.getByRole('button', { name: 'Continue' }));
    await userEvent.click(screen.getByRole('button', { name: 'My Cloud' }));
    expect(
      screen.getByRole('menuitemradio', { name: /My Cloud/ }),
    ).toHaveAttribute('aria-checked', 'true');
    await userEvent.click(
      screen.getByRole('menuitemradio', { name: /Robot Lab/ }),
    );
    await userEvent.click(
      screen.getByRole('button', { name: /Confirm|Connect/ }),
    );

    expect(confirmAction).toHaveBeenCalledWith(teamSpace);
  });
});

describe('CloudConnectorConnectDialog', () => {
  it('shows the first letter of the email for the private space', () => {
    renderSpaceSelector({ userEmail: 'daniele@example.com' });

    expect(selectedAvatar('My Cloud')).toBe('D');
  });

  it('shows the first letter of the name over the email when both are set', () => {
    renderSpaceSelector({
      userName: 'Daniele',
      userEmail: 'vittorio@example.com',
    });

    expect(selectedAvatar('My Cloud')).toBe('D');
  });

  it('shows the name initials for the private space when there is no email', () => {
    renderSpaceSelector();

    expect(selectedAvatar('My Cloud')).toBe('MC');
  });

  it('shows the name initials for any other space', () => {
    renderSpaceSelector({
      userEmail: 'daniele@example.com',
      organizations: [teamSpace],
    });

    expect(selectedAvatar('Robot Lab')).toBe('RL');
  });
});
