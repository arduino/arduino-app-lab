import { BrickDetails } from '@cloud-editor-mono/infrastructure';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import styles from './brick-meta.module.scss';
import { BrickMeta, getBrickMetaItems } from './BrickMeta';

const brick: BrickDetails = {
  id: 'arduino:object_detection',
  name: 'Object detection',
  author: 'Arduino',
};

describe('BrickMeta', () => {
  it('shows the author with no separator', () => {
    render(<BrickMeta brick={brick} />);

    expect(screen.getByText('Arduino')).toBeInTheDocument();
    expect(screen.queryByText('·')).not.toBeInTheDocument();
  });

  it('shows an Arduino author as a badge', () => {
    render(<BrickMeta brick={brick} />);

    expect(
      screen.getByText('Arduino').closest(`.${styles['badge']}`),
    ).toBeInTheDocument();
  });

  it('shows another author as plain text, not a badge', () => {
    render(<BrickMeta brick={{ ...brick, author: 'Jane Doe' }} />);

    expect(screen.getByText('Jane Doe')).toBeInTheDocument();
    expect(
      screen.getByText('Jane Doe').closest(`.${styles['badge']}`),
    ).toBeNull();
  });

  it('shows a built-in Brick author as a badge', () => {
    render(<BrickMeta brick={{ ...brick, source: 'builtin' }} />);

    expect(
      screen.getByText('Arduino').closest(`.${styles['badge']}`),
    ).toBeInTheDocument();
  });

  it('shows an index Brick with author Arduino as plain text', () => {
    render(<BrickMeta brick={{ ...brick, source: 'index' }} />);

    expect(
      screen.getByText('Arduino').closest(`.${styles['badge']}`),
    ).toBeNull();
  });

  it('shows a built-in Brick by another author as plain text', () => {
    render(
      <BrickMeta brick={{ ...brick, source: 'builtin', author: 'Qualcomm' }} />,
    );

    expect(
      screen.getByText('Qualcomm').closest(`.${styles['badge']}`),
    ).toBeNull();
  });

  it('renders nothing for a brick with no author', () => {
    const { container } = render(
      <BrickMeta brick={{ ...brick, author: undefined }} />,
    );

    expect(container).toBeEmptyDOMElement();
  });

  it('renders nothing with no brick', () => {
    const { container } = render(<BrickMeta />);

    expect(container).toBeEmptyDOMElement();
  });

  it('maps the author to the only item', () => {
    expect(
      getBrickMetaItems(brick).map(({ id, label, badge }) => [
        id,
        label,
        badge,
      ]),
    ).toEqual([['author', 'Arduino', true]]);
  });

  it('shows the version after the author, with a separator', () => {
    render(<BrickMeta brick={brick} version="0.4.0" />);

    expect(screen.getByText('0.4.0')).toBeInTheDocument();
    expect(screen.getByText('·')).toBeInTheDocument();
    expect(getBrickMetaItems(brick, '0.4.0').map((item) => item.id)).toEqual([
      'author',
      'version',
    ]);
  });

  it('shows the license after the version', () => {
    const licensed = { ...brick, author: 'GreenLab', license: 'Apache 2.0' };
    render(<BrickMeta brick={licensed} version="0.4.0" />);

    expect(screen.getByText('Apache 2.0')).toBeInTheDocument();
    expect(getBrickMetaItems(licensed, '0.4.0').map((item) => item.id)).toEqual(
      ['author', 'version', 'license'],
    );
  });

  it('opens the repository through onOpenLink, not in App Lab', async () => {
    const onOpenLink = vi.fn();
    const url = 'https://example.com/greenlab/plant-moisture-alerts';
    render(
      <BrickMeta
        brick={{ ...brick, author: 'GreenLab', repo_url: url }}
        onOpenLink={onOpenLink}
      />,
    );

    const link = screen.getByRole('link', { name: 'Repository' });
    expect(link).toHaveAttribute('href', url);
    expect(screen.getByText('·')).toBeInTheDocument();
    await userEvent.click(link);
    expect(onOpenLink).toHaveBeenCalledWith(url);
  });

  it('shows no Repository link with no handler or no URL', () => {
    const url = 'https://example.com/repo';
    const { rerender } = render(
      <BrickMeta brick={{ ...brick, repo_url: url }} />,
    );
    expect(screen.queryByRole('link')).not.toBeInTheDocument();

    rerender(<BrickMeta brick={brick} onOpenLink={vi.fn()} />);
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });
});
