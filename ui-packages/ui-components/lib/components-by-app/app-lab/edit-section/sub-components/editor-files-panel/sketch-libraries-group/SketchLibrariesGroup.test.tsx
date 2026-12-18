import { AppDetailedInfo } from '@cloud-editor-mono/infrastructure';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { IntlProvider } from 'react-intl';
import { describe, expect, it, vi } from 'vitest';

import { createState } from '../../editor-sidebar/editorSidebar.fixture';
import { SketchLibrariesGroup } from './SketchLibrariesGroup';

const renderGroup = (
  deleteSketchLibrary: (id: string, version: string) => Promise<boolean>,
  app?: AppDetailedInfo,
): void => {
  render(
    <IntlProvider locale="en">
      <SketchLibrariesGroup
        state={createState({
          app,
          appLibraries: [{ id: 'Servo', version: '1.2.0' }],
          deleteSketchLibrary,
        })}
        isReadOnly={false}
        canAddSketchLibrary
        sketchLibrariesButtonProps={{ label: 'Libraries', onClick: vi.fn() }}
        openSketchLibrariesPanel={vi.fn()}
        collapsedGroups={{
          bricks: false,
          sketchLibraries: false,
          files: false,
        }}
        onToggleGroup={vi.fn()}
      />
    </IntlProvider>,
  );
};

const openRemoveDialog = async (): Promise<HTMLElement> => {
  fireEvent.contextMenu(
    screen.getByRole('button', { name: /Servo/, hidden: true }),
  );
  await userEvent.click(screen.getByRole('menuitem', { name: 'Remove' }));
  return screen.getByRole('dialog', { name: 'Remove library' });
};

describe('SketchLibrariesGroup', () => {
  it('asks for confirmation before it removes a library', async () => {
    const deleteSketchLibrary = vi.fn(() => Promise.resolve(true));
    renderGroup(deleteSketchLibrary);

    const dialog = await openRemoveDialog();

    expect(within(dialog).getByText('Remove Servo?')).toBeInTheDocument();
    expect(deleteSketchLibrary).not.toHaveBeenCalled();

    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Cancel' }),
    );

    expect(deleteSketchLibrary).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('names the App in the question when the App is known', async () => {
    renderGroup(
      vi.fn(() => Promise.resolve(true)),
      { name: 'AA' } as AppDetailedInfo,
    );

    const dialog = await openRemoveDialog();

    expect(
      within(dialog).getByText('Remove Servo from AA?'),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText(
        'AA’s sketch won’t use it anymore. If the code still includes it, the sketch won’t compile.',
      ),
    ).toBeInTheDocument();
  });

  it('shows Remove as loading until the library is removed', async () => {
    let finish: (removed: boolean) => void = () => undefined;
    const deleteSketchLibrary = vi.fn(
      () =>
        new Promise<boolean>((resolve) => {
          finish = resolve;
        }),
    );
    renderGroup(deleteSketchLibrary);

    const dialog = await openRemoveDialog();
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Remove' }),
    );

    expect(deleteSketchLibrary).toHaveBeenCalledWith('Servo', '1.2.0');
    expect(
      within(dialog).getByRole('button', { name: 'Remove' }),
    ).toHaveAttribute('aria-busy', 'true');
    expect(
      within(dialog).getByRole('button', { name: 'Cancel' }),
    ).toBeEnabled();

    finish(true);

    await vi.waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('can be closed while the library is being removed', async () => {
    const deleteSketchLibrary = vi.fn(
      () => new Promise<boolean>(() => undefined),
    );
    renderGroup(deleteSketchLibrary);

    const dialog = await openRemoveDialog();
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Remove' }),
    );
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Cancel' }),
    );

    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('stays open when the library is not removed', async () => {
    const deleteSketchLibrary = vi.fn(() => Promise.resolve(false));
    renderGroup(deleteSketchLibrary);

    const dialog = await openRemoveDialog();
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Remove' }),
    );

    await vi.waitFor(() =>
      expect(
        within(dialog).getByRole('button', { name: 'Remove' }),
      ).not.toHaveAttribute('aria-busy'),
    );
    expect(screen.getByRole('dialog')).toBe(dialog);
  });
});
