import { fireEvent, render, screen } from '@testing-library/react';
import { IntlProvider } from 'react-intl';
import { describe, expect, it, vi } from 'vitest';

import { BrickListItem } from './BrickListItem';
import { BricksListItemProps } from './BrickListItem.type';

const brick = {
  id: 'arduino:object_detection',
  name: 'Object detection',
  description: 'Detects objects in an image',
  author: 'Arduino',
  require_model: true,
};

const renderItem = (props: Partial<BricksListItemProps> = {}): void => {
  render(
    <IntlProvider locale="en">
      <BrickListItem brick={brick} {...props} />
    </IntlProvider>,
  );
};

describe('BrickListItem', () => {
  it('shows the author under the description', () => {
    renderItem();

    expect(screen.getByText('Detects objects in an image')).toBeInTheDocument();
    expect(screen.getByText('by Arduino')).toBeInTheDocument();
  });

  it('shows "by you" without a logo for a custom Brick of the App', () => {
    renderItem({ brick: { ...brick, author: 'App' }, showAuthorIcon: true });

    expect(screen.getByText('by you').querySelector('svg')).toBeNull();
    expect(screen.queryByText('by App')).not.toBeInTheDocument();
  });

  it('shows "by you" for a local Brick with no author', () => {
    renderItem({ brick: { ...brick, author: undefined, source: 'local' } });

    expect(screen.getByText('by you')).toBeInTheDocument();
  });

  it('shows no author line when the brick has no author', () => {
    renderItem({ brick: { ...brick, author: undefined } });

    expect(screen.queryByText(/^by /)).not.toBeInTheDocument();
  });

  it('shows the Arduino logo before an Arduino author with showAuthorIcon', () => {
    renderItem({ showAuthorIcon: true });

    expect(
      screen.getByText('by Arduino').querySelector('svg'),
    ).toBeInTheDocument();
  });

  it('shows no logo before another author or without showAuthorIcon', () => {
    const { unmount } = render(
      <IntlProvider locale="en">
        <BrickListItem brick={brick} />
      </IntlProvider>,
    );
    expect(screen.getByText('by Arduino').querySelector('svg')).toBeNull();
    unmount();

    renderItem({
      brick: { ...brick, author: 'Jane Doe' },
      showAuthorIcon: true,
    });
    expect(screen.getByText('by Jane Doe').querySelector('svg')).toBeNull();
  });

  it('shows the Arduino logo for a built-in Brick', () => {
    renderItem({
      brick: { ...brick, source: 'builtin' },
      showAuthorIcon: true,
    });

    expect(
      screen.getByText('by Arduino').querySelector('svg'),
    ).toBeInTheDocument();
  });

  it('shows no Arduino logo for an index Brick with author Arduino', () => {
    renderItem({ brick: { ...brick, source: 'index' }, showAuthorIcon: true });

    expect(screen.getByText('by Arduino').querySelector('svg')).toBeNull();
  });

  it('shows no Arduino logo for a built-in Brick by another author', () => {
    renderItem({
      brick: { ...brick, source: 'builtin', author: 'Qualcomm' },
      showAuthorIcon: true,
    });

    expect(screen.getByText('by Qualcomm').querySelector('svg')).toBeNull();
  });

  it('shows the AI badge by default and hides it with showAiBadge false', () => {
    const { unmount } = render(
      <IntlProvider locale="en">
        <BrickListItem brick={brick} />
      </IntlProvider>,
    );
    expect(screen.getByText('AI')).toBeInTheDocument();
    unmount();

    renderItem({ showAiBadge: false });
    expect(screen.queryByText('AI')).not.toBeInTheDocument();
  });

  it('marks the row flat only for the flat appearance', () => {
    const { unmount } = render(
      <IntlProvider locale="en">
        <BrickListItem brick={brick} />
      </IntlProvider>,
    );
    expect(screen.getByRole('button').className).not.toMatch(/flat/);
    unmount();

    renderItem({ appearance: 'flat' });
    expect(screen.getByRole('button').className).toMatch(/flat/);
  });

  it('hides the description and the author when not expanded', () => {
    renderItem({ expanded: false });

    expect(screen.getByText('Object detection')).toBeInTheDocument();
    expect(
      screen.queryByText('Detects objects in an image'),
    ).not.toBeInTheDocument();
    expect(screen.queryByText('by Arduino')).not.toBeInTheDocument();
  });

  it('passes the Brick to onDoubleClick', () => {
    const onDoubleClick = vi.fn();
    renderItem({ onDoubleClick });

    fireEvent.doubleClick(screen.getByRole('button'));
    expect(onDoubleClick).toHaveBeenCalledWith(brick);
  });

  it('opens the Brick with Enter and cancels the click when onDoubleClick is given', () => {
    const onClick = vi.fn();
    const onDoubleClick = vi.fn();
    renderItem({ onClick, onDoubleClick });

    const notCancelled = fireEvent.keyDown(screen.getByRole('button'), {
      key: 'Enter',
    });

    expect(notCancelled).toBe(false);
    expect(onDoubleClick).toHaveBeenCalledWith(brick);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('leaves Enter to the button without onDoubleClick', () => {
    renderItem({ onClick: vi.fn() });

    const notCancelled = fireEvent.keyDown(screen.getByRole('button'), {
      key: 'Enter',
    });

    expect(notCancelled).toBe(true);
  });

  it('is not draggable without onDragStart', () => {
    renderItem();

    expect(screen.getByRole('button')).not.toHaveAttribute('draggable', 'true');
  });

  it('sets empty text/plain data, so a drop inserts no text', () => {
    const onDragStart = vi.fn();
    const onDragEnd = vi.fn();
    renderItem({ onDragStart, onDragEnd });
    const row = screen.getByRole('button');
    const setData = vi.fn();

    expect(row).toHaveAttribute('draggable', 'true');
    fireEvent.dragStart(row, { dataTransfer: { setData } });
    expect(setData).toHaveBeenCalledWith('text/plain', '');
    expect(onDragStart).toHaveBeenCalledWith(brick);
    fireEvent.dragEnd(row);
    expect(onDragEnd).toHaveBeenCalledOnce();
  });

  it('does not start a drag for a Brick with no id', () => {
    const onDragStart = vi.fn();
    renderItem({ brick: { ...brick, id: undefined }, onDragStart });

    fireEvent.dragStart(screen.getByRole('button'), {
      dataTransfer: { setData: vi.fn() },
    });
    expect(onDragStart).not.toHaveBeenCalled();
  });
});
