import { render } from '@testing-library/react';

import styles from './brick-icon.module.scss';
import BrickIcon from './BrickIcon';

describe('BrickIcon', () => {
  it.each([
    'ui',
    'storage',
    'api',
    'location',
    'image',
    'video',
    'audio',
    'text',
    'sensor',
    'cloud',
  ])('renders its own icon and colour for the "%s" category', (category) => {
    const { container } = render(<BrickIcon category={category} />);

    expect(styles[category]).toBeDefined();
    expect(container.firstChild).toHaveClass(styles[category]);
    expect(container.querySelector('svg')?.outerHTML).not.toBe(
      render(<BrickIcon />).container.querySelector('svg')?.outerHTML,
    );
  });

  it.each(['miscellaneous', '', 'unknown', 'iot'])(
    'renders the default icon for the "%s" category',
    (category) => {
      const { container } = render(<BrickIcon category={category} />);

      expect(container.querySelector('svg')?.outerHTML).toBe(
        render(<BrickIcon />).container.querySelector('svg')?.outerHTML,
      );
    },
  );
});
