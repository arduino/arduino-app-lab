import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { IntlProvider } from 'react-intl';
import { describe, expect, it, vi } from 'vitest';

import { BrickDetailModel } from '../AiModel.type';
import { AiModelMenu, AiModelMenuProps } from './AiModelMenu';

const FILE_URL =
  'https://huggingface.co/unsloth/SmolLM2-135M-Instruct-GGUF/blob/main/SmolLM2.gguf';

const model = (overrides: Partial<BrickDetailModel>): BrickDetailModel => ({
  id: 'model-1',
  name: 'Model',
  description: '',
  source: 'huggingface',
  origin: 'curated',
  isBuiltIn: false,
  isInstalled: true,
  metadata: { 'source-model-url': FILE_URL },
  ...overrides,
});

const edgeImpulseModel = model({
  edgeImpulseProps: { projectId: '757509', impulses: [] },
});

const renderMenu = (props: Partial<AiModelMenuProps>): AiModelMenuProps => {
  const allProps: AiModelMenuProps = {
    model: model({}),
    isEdgeImpulse: false,
    openModelPage: vi.fn(),
    removeModel: vi.fn(),
    openForceRemoveDialog: vi.fn(),
    ...props,
  };
  render(
    <IntlProvider locale="en">
      <AiModelMenu {...allProps} />
    </IntlProvider>,
  );
  return allProps;
};

const openMenu = async (): Promise<string[]> => {
  await userEvent.click(screen.getByRole('button', { name: 'Model options' }));
  return screen.getAllByRole('menuitem').map((item) => item.textContent ?? '');
};

describe('AiModelMenu', () => {
  it('uninstalls an installed model and marks it installed', async () => {
    const { removeModel } = renderMenu({});

    expect(screen.getByText('Installed')).toBeVisible();
    expect(await openMenu()).toEqual(['Uninstall']);
    await userEvent.click(screen.getByRole('menuitem', { name: 'Uninstall' }));

    expect(removeModel).toHaveBeenCalledWith('model-1');
  });

  it('asks before uninstalling a model in use', async () => {
    const { removeModel, openForceRemoveDialog } = renderMenu({
      forceRemove: true,
    });

    await openMenu();
    await userEvent.click(screen.getByRole('menuitem', { name: 'Uninstall' }));

    expect(openForceRemoveDialog).toHaveBeenCalledOnce();
    expect(removeModel).not.toHaveBeenCalled();
  });

  it('renders nothing for a model that cannot be uninstalled', () => {
    renderMenu({ model: model({ isInstalled: false }) });

    expect(screen.queryByRole('button')).toBeNull();
  });

  it('offers Edit model for an Edge Impulse model without an installed impulse', async () => {
    const { openModelPage } = renderMenu({
      model: edgeImpulseModel,
      isEdgeImpulse: true,
      selectedImpulse: {
        id: 'impulse-1',
        name: 'Impulse',
        isInstalled: false,
        installedModelId: undefined,
      },
    });

    expect(await openMenu()).toEqual(['Edit model']);
    await userEvent.click(screen.getByRole('menuitem', { name: 'Edit model' }));

    expect(openModelPage).toHaveBeenCalledWith('model-1', 'impulse-1');
  });

  it('uninstalls the installed impulse of an Edge Impulse model', async () => {
    const { removeModel } = renderMenu({
      model: edgeImpulseModel,
      isEdgeImpulse: true,
      selectedImpulse: {
        id: 'impulse-1',
        name: 'Impulse',
        isInstalled: true,
        installedModelId: 'installed-1',
      },
    });

    expect(await openMenu()).toEqual(['Edit model', 'Uninstall']);
    await userEvent.click(screen.getByRole('menuitem', { name: 'Uninstall' }));

    expect(removeModel).toHaveBeenCalledWith('installed-1');
  });
});
