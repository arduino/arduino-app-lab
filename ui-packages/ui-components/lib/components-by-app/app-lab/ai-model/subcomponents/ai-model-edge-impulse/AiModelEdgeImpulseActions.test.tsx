import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { IntlProvider } from 'react-intl';
import { describe, expect, it, vi } from 'vitest';

import { AiModelImpulse, BrickDetailModel } from '../../AiModel.type';
import {
  AiModelEdgeImpulseActions,
  AiModelEdgeImpulseActionsProps,
} from './AiModelEdgeImpulseActions';

const installed: AiModelImpulse = {
  id: 'a',
  name: 'Impulse A',
  isInstalled: true,
  installedModelId: 'model-a',
};
const other: AiModelImpulse = {
  id: 'b',
  name: 'Impulse B',
  isInstalled: true,
  installedModelId: 'model-b',
};

const renderActions = (
  props: Partial<AiModelEdgeImpulseActionsProps> = {},
): AiModelEdgeImpulseActionsProps => {
  const allProps: AiModelEdgeImpulseActionsProps = {
    model: { id: 'ei', name: 'EI' } as BrickDetailModel,
    impulses: [installed, other],
    selectedImpulse: installed,
    isModelInUse: false,
    setSelectedImpulseId: vi.fn(),
    onModelSelect: vi.fn(),
    ...props,
  };
  render(
    <IntlProvider locale="en">
      <AiModelEdgeImpulseActions {...allProps} />
    </IntlProvider>,
  );
  return allProps;
};

const field = (): HTMLElement =>
  screen.getByRole('button', { name: /Impulse/ });

describe('AiModelEdgeImpulseActions impulse picker', () => {
  it('shows the selected impulse as installed and picks another one', async () => {
    const { setSelectedImpulseId, onModelSelect } = renderActions();

    expect(field()).toHaveTextContent('Impulse A');
    expect(field()).toHaveTextContent('Installed');
    await userEvent.click(field());
    await userEvent.click(screen.getByRole('option', { name: 'Impulse B' }));

    expect(setSelectedImpulseId).toHaveBeenCalledWith('b');
    expect(onModelSelect).not.toHaveBeenCalled();
  });

  it('switches the model in use to the picked installed impulse', async () => {
    const { onModelSelect } = renderActions({
      isModelInUse: true,
      inUseModelId: 'model-a',
    });

    await userEvent.click(field());
    await userEvent.click(screen.getByRole('option', { name: 'Impulse B' }));

    expect(onModelSelect).toHaveBeenCalledWith('model-b');
  });
});
