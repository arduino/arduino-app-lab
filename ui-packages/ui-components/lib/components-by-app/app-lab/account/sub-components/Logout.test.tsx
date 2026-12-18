import type { ArduinoUser } from '@bcmi-labs/art-auth';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { IntlProvider } from 'react-intl';
import { describe, expect, it, vi } from 'vitest';

import Logout from './Logout';

describe('Logout', () => {
  it('logs out from the options menu', async () => {
    const logout = vi.fn();
    render(
      <IntlProvider locale="en">
        <Logout user={null} logout={logout} />
      </IntlProvider>,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Log out' }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Log out' }));

    expect(logout).toHaveBeenCalledOnce();
  });
});

// The shape App Lab receives: ID-token claims from Auth0, nothing from the Users API.
const baseUser: ArduinoUser = {
  sub: 'arduino|123',
  'http://arduino.cc/id': '123',
  'http://arduino.cc/username': 'jane-doe',
  'http://arduino.cc/logins': 1,
  email: 'jane@example.com',
  name: 'Jane Doe',
  picture: '',
};

const renderLogout = (user: ArduinoUser): HTMLElement => {
  const { container } = render(
    <IntlProvider locale="en">
      <Logout user={user} logout={vi.fn()} />
    </IntlProvider>,
  );

  return container;
};

describe('App Lab account profile', () => {
  it('shows the combined name when split name fields are missing', () => {
    renderLogout(baseUser);

    expect(screen.getByText('Jane Doe')).toBeTruthy();
  });

  it('joins given and family name when both are present', () => {
    renderLogout({ ...baseUser, given_name: 'Jane', family_name: 'Smith' });

    expect(screen.getByText('Jane Smith')).toBeTruthy();
  });

  it('shows the Auth0 picture without sending a Referer', () => {
    const container = renderLogout({
      ...baseUser,
      picture: 'https://example.com/jane.jpeg',
    });

    const img = container.querySelector('img');
    expect(img?.getAttribute('src')).toBe('https://example.com/jane.jpeg');
    expect(img?.getAttribute('referrerpolicy')).toBe('no-referrer');
  });

  it('renders no image when there is no picture', () => {
    const container = renderLogout(baseUser);

    expect(container.querySelector('img')).toBeNull();
  });

  it('hides the image when it fails to load, so no broken icon shows', () => {
    const container = renderLogout({
      ...baseUser,
      picture: 'https://example.com/missing.jpeg',
    });

    fireEvent.error(container.querySelector('img') as HTMLImageElement);

    expect(container.querySelector('img')).toBeNull();
  });
});
