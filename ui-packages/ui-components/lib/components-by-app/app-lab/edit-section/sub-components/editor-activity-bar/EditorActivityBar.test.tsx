import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ComponentProps } from 'react';
import { IntlProvider } from 'react-intl';
import { describe, expect, it, vi } from 'vitest';

import styles from './editor-activity-bar.module.scss';
import { EditorActivityBar } from './EditorActivityBar';

const renderBar = (
  props: Partial<ComponentProps<typeof EditorActivityBar>> = {},
): ReturnType<typeof render> =>
  render(
    <IntlProvider locale="en">
      <EditorActivityBar
        isCollapsed={false}
        isFilesPanelActive={true}
        onToggleCollapsed={vi.fn()}
        onOpenFilesPanel={vi.fn()}
        onOpenBricksPanel={vi.fn()}
        bricksDisabled={false}
        sketchLibrariesButtonProps={{
          label: 'Sketch libraries',
          onClick: vi.fn(),
        }}
        {...props}
      />
    </IntlProvider>,
  );

describe('EditorActivityBar', () => {
  it('keeps Files unselected when the expanded sidebar shows another view', () => {
    renderBar({ isCollapsed: false, isFilesPanelActive: false });

    expect(screen.getByRole('button', { name: 'Files' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });

  it.each([
    { isCollapsed: false, name: 'Collapse' },
    { isCollapsed: true, name: 'Expand' },
  ])(
    'offers $name when collapsed is $isCollapsed',
    async ({ isCollapsed, name }) => {
      const onToggleCollapsed = vi.fn();
      renderBar({ isCollapsed, onToggleCollapsed });

      await userEvent.click(screen.getByRole('button', { name }));

      expect(onToggleCollapsed).toHaveBeenCalledOnce();
    },
  );

  it('marks the sidebar toggle for the hover-only background while the sidebar is open', () => {
    renderBar({ isCollapsed: false });

    const toggle = screen.getByRole('button', { name: 'Collapse' });
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(toggle.classList.contains(styles['sidebar-toggle'])).toBe(true);
  });

  it('opens Files with the keyboard while the panel is closed', async () => {
    const user = userEvent.setup();
    const onOpenFilesPanel = vi.fn();
    renderBar({ isCollapsed: true, onOpenFilesPanel });

    await user.tab();
    expect(screen.getByRole('button', { name: 'Expand' })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'Files' })).toHaveFocus();
    await user.keyboard('{Enter}');

    expect(onOpenFilesPanel).toHaveBeenCalledOnce();
  });

  it('opens the existing Brick flow', async () => {
    const onOpenBricksPanel = vi.fn();
    renderBar({ onOpenBricksPanel });

    await userEvent.click(screen.getByRole('button', { name: 'Bricks' }));

    expect(onOpenBricksPanel).toHaveBeenCalledOnce();
  });

  it('keeps the Brick action disabled for a read-only app', async () => {
    const onOpenBricksPanel = vi.fn();
    renderBar({ bricksDisabled: true, onOpenBricksPanel });

    const button = screen.getByRole('button', { name: 'Bricks' });
    await userEvent.click(button);

    expect(button).toBeDisabled();
    expect(onOpenBricksPanel).not.toHaveBeenCalled();
  });

  it('opens sketch libraries from its button while collapsed', async () => {
    const onOpenLibraries = vi.fn();
    renderBar({
      isCollapsed: true,
      sketchLibrariesButtonProps: {
        label: 'Sketch libraries',
        onClick: onOpenLibraries,
      },
    });

    await userEvent.click(
      screen.getByRole('button', { name: 'Sketch libraries' }),
    );

    expect(onOpenLibraries).toHaveBeenCalledOnce();
  });

  it('shows Search only when the host passes it, and opens it on press', async () => {
    const onOpenPanel = vi.fn();
    const { unmount } = renderBar();
    expect(
      screen.queryByRole('button', { name: 'Search in files' }),
    ).toBeNull();
    unmount();

    renderBar({
      search: { label: 'Search in files', isPanelActive: true, onOpenPanel },
    });
    const button = screen.getByRole('button', { name: 'Search in files' });
    await userEvent.click(button);

    expect(button).toHaveAttribute('aria-pressed', 'true');
    expect(onOpenPanel).toHaveBeenCalledOnce();
  });

  it.each([
    [true, true],
    [false, false],
  ])(
    'marks the bar collapsed only when the sidebar is collapsed (collapsed: %s)',
    (isCollapsed, hasClass) => {
      renderBar({ isCollapsed });

      expect(
        screen.getByRole('navigation').classList.contains(styles['collapsed']),
      ).toBe(hasClass);
    },
  );
});
