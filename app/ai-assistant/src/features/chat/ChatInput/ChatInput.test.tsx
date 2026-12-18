import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { ChatInput } from './ChatInput';

// jsdom has no layout engine; the textarea auto-grow uses ResizeObserver.
vi.stubGlobal(
  'ResizeObserver',
  class {
    observe = vi.fn();
    unobserve = vi.fn();
    disconnect = vi.fn();
  },
);

const renderInput = (
  onAddProvider?: VoidFunction,
): { setModel: ReturnType<typeof vi.fn> } => {
  const setModel = vi.fn().mockResolvedValue(undefined);
  render(
    <ChatInput
      isStreaming={false}
      canCompose
      onSend={vi.fn()}
      onStop={vi.fn()}
      models={[
        { id: 'opencode/big-pickle', name: 'Big Pickle' },
        { id: 'opencode/space-bunny', name: 'Space Bunny' },
      ]}
      currentModelId="opencode/big-pickle"
      setModel={setModel}
      modes={[]}
      setMode={vi.fn()}
      onAddProvider={onAddProvider}
    />,
  );
  return { setModel };
};

describe('ChatInput model menu', () => {
  it('ends with a row that opens the provider settings', () => {
    const onAddProvider = vi.fn();
    const { setModel } = renderInput(onAddProvider);

    fireEvent.click(screen.getByRole('button', { name: 'Model' }));
    expect(screen.getByText('Opens Settings')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Add provider'));

    expect(onAddProvider).toHaveBeenCalledTimes(1);
    expect(setModel).not.toHaveBeenCalled();
  });

  it('has no such row without a way to open the settings', () => {
    renderInput();

    fireEvent.click(screen.getByRole('button', { name: 'Model' }));

    expect(screen.getByText('Space Bunny')).toBeInTheDocument();
    expect(screen.queryByText('Add provider')).toBeNull();
  });
});

// In the engine's alphabetical order, with the provider in the name as the engine sends it.
const freeModels = [
  { id: 'opencode/beam-free', name: 'OpenCode/Beam Free', free: true },
  { id: 'opencode/big-pickle', name: 'OpenCode/Big Pickle', free: true },
  { id: 'opencode/grok-code', name: 'OpenCode/Grok Code', free: true },
  {
    id: 'opencode/mimo-v2.6-flash-free',
    name: 'OpenCode/MiMo Flash',
    free: true,
  },
  {
    id: 'opencode/nemotron-3-ultra-free',
    name: 'OpenCode/Nemotron Ultra',
    free: true,
  },
  {
    id: 'opencode/space-bunny-free',
    name: 'OpenCode/Space Bunny',
    free: true,
  },
];

const renderGrouped = (
  models: { id: string; name: string; free?: boolean }[],
  currentModelId = models[0].id,
): { setModel: ReturnType<typeof vi.fn> } => {
  const setModel = vi.fn().mockResolvedValue(undefined);
  render(
    <ChatInput
      isStreaming={false}
      canCompose
      onSend={vi.fn()}
      onStop={vi.fn()}
      models={models}
      currentModelId={currentModelId}
      setModel={setModel}
      modes={[]}
      setMode={vi.fn()}
      onAddProvider={vi.fn()}
      providerNames={{ anthropic: 'Anthropic' }}
      freeModelsLabel="OpenCode free models"
    />,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Model' }));
  return { setModel };
};

describe('ChatInput model menu by provider', () => {
  it('lists every free model on the first level, with no Other models, when no provider is connected', () => {
    renderGrouped(freeModels);

    const menu = within(screen.getByRole('listbox'));
    expect(
      menu.getAllByRole('option').map((option) => option.textContent),
    ).toEqual([
      'Beam Free',
      'Big Pickle',
      'Grok Code',
      'MiMo Flash',
      'Nemotron Ultra',
      'Space Bunny',
      'Add providerOpens Settings',
    ]);
    expect(screen.queryByText('Other models')).toBeNull();
  });

  it('lists the connected providers under their names and every free model behind Other models', () => {
    const { setModel } = renderGrouped([
      { id: 'anthropic/claude-sonnet', name: 'Anthropic/Claude Sonnet' },
      ...freeModels,
    ]);

    const menu = within(screen.getByRole('listbox'));
    expect(menu.getByText('Anthropic')).toBeInTheDocument();
    expect(menu.getByText('Claude Sonnet')).toBeInTheDocument();
    expect(screen.queryByText('Big Pickle')).toBeNull();

    fireEvent.click(screen.getByText('Other models'));

    const otherModels = within(
      screen.getByRole('listbox', { name: 'Other models' }),
    );
    expect(otherModels.getByText('OpenCode free models')).toBeInTheDocument();
    expect(otherModels.getByText('Big Pickle')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Grok Code'));

    expect(setModel).toHaveBeenCalledWith('opencode/grok-code');
  });

  it('keeps Add provider as the last row', () => {
    renderGrouped(freeModels);

    const options = within(screen.getByRole('listbox')).getAllByRole('option');
    expect(options[options.length - 1]).toHaveTextContent('Add provider');
  });

  // Only the engine's own flag makes a model free: a paid model of the same provider is listed with the paid ones.
  it('groups a paid model of the engine provider by itself, named without the provider', () => {
    renderGrouped([
      { id: 'opencode/claude-opus-5', name: 'OpenCode/Claude Opus 5' },
      { id: 'github-copilot/gpt-5', name: 'GitHub Copilot/GPT-5' },
      ...freeModels,
    ]);

    const menu = within(screen.getByRole('listbox'));
    expect(menu.getByText('OpenCode')).toBeInTheDocument();
    expect(menu.getByText('Claude Opus 5')).toBeInTheDocument();
    expect(menu.getByText('GitHub Copilot')).toBeInTheDocument();
    expect(menu.getByText('GPT-5')).toBeInTheDocument();
    expect(menu.queryByText('Big Pickle')).toBeNull();
    expect(menu.getByText('Other models')).toBeInTheDocument();
  });

  it('marks Other models when the selected model is behind it', () => {
    renderGrouped(
      [
        { id: 'anthropic/claude-sonnet', name: 'Anthropic/Claude Sonnet' },
        ...freeModels,
      ],
      'opencode/grok-code',
    );

    const otherModels = screen.getByRole('button', { name: 'Other models' });
    expect(otherModels.closest('li')).toHaveAttribute('aria-selected', 'true');
  });

  // Portaled to the body, the second level is out of the tab order: the keys move focus into it and back.
  it('moves through the second level with the keyboard and back to its row', () => {
    renderGrouped([
      { id: 'anthropic/claude-sonnet', name: 'Anthropic/Claude Sonnet' },
      ...freeModels,
    ]);
    const otherModels = screen.getByRole('button', { name: 'Other models' });
    otherModels.focus();

    fireEvent.keyDown(otherModels, { key: 'ArrowRight' });
    const second = within(
      screen.getByRole('listbox', { name: 'Other models' }),
    );
    expect(document.activeElement).toBe(
      second.getByRole('button', { name: 'Beam Free' }),
    );

    fireEvent.keyDown(document.activeElement as Element, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(
      second.getByRole('button', { name: 'Big Pickle' }),
    );

    fireEvent.keyDown(document.activeElement as Element, { key: 'Escape' });
    expect(screen.queryByRole('listbox', { name: 'Other models' })).toBeNull();
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    expect(document.activeElement).toBe(otherModels);

    fireEvent.keyDown(otherModels, { key: 'ArrowRight' });
    fireEvent.keyDown(document.activeElement as Element, { key: 'ArrowLeft' });
    expect(screen.queryByRole('listbox', { name: 'Other models' })).toBeNull();
    expect(document.activeElement).toBe(otherModels);
  });

  it('puts focus back in the composer after a pick from the second level', () => {
    const { setModel } = renderGrouped([
      { id: 'anthropic/claude-sonnet', name: 'Anthropic/Claude Sonnet' },
      ...freeModels,
    ]);

    fireEvent.click(screen.getByText('Other models'));
    fireEvent.click(screen.getByText('Grok Code'));

    expect(setModel).toHaveBeenCalledWith('opencode/grok-code');
    expect(document.activeElement).toBe(screen.getByRole('textbox'));
  });
});

// 15 models: the fewest that get a search field.
const providerModels = [
  { id: 'anthropic/claude-sonnet', name: 'Anthropic/Claude Sonnet' },
  ...[1, 2, 3, 4, 5, 6].map((n) => ({
    id: `anthropic/claude-opus-${n}`,
    name: `Anthropic/Claude Opus ${n}`,
  })),
  { id: 'google/gemini-flash', name: 'Google/Gemini Flash' },
  { id: 'openrouter/gemma-3', name: 'OpenRouter/Gemma 3' },
  ...freeModels,
];

const search = (text: string): void => {
  fireEvent.change(screen.getByRole('textbox', { name: 'Search models' }), {
    target: { value: text },
  });
};

describe('ChatInput model search', () => {
  it('opens with the focus in the search field', () => {
    renderGrouped(providerModels);

    expect(document.activeElement).toBe(
      screen.getByRole('textbox', { name: 'Search models' }),
    );
  });

  it('keeps the results grouped, with the matching free models as the last group', () => {
    renderGrouped(providerModels);

    search('GE');

    const menu = within(screen.getByRole('listbox'));
    expect(menu.getByText('Google')).toBeInTheDocument();
    expect(menu.getByText('OpenRouter')).toBeInTheDocument();
    expect(menu.queryByText('Anthropic')).toBeNull();
    expect(
      menu.getAllByRole('option').map((option) => option.textContent),
    ).toEqual(['Gemini Flash', 'Gemma 3']);

    search('i');

    expect(menu.getByText('OpenCode free models')).toBeInTheDocument();
    expect(menu.getByText('MiMo Flash')).toBeInTheDocument();
    expect(menu.queryByText('Other models')).toBeNull();
    expect(menu.queryByText('Add provider')).toBeNull();
  });

  it('says so when no model matches', () => {
    renderGrouped(providerModels);

    search('gpt-9');

    // Outside an IntlProvider, useI18n returns the message without its values.
    expect(screen.getByText(/^No models match/)).toBeInTheDocument();
    expect(screen.queryAllByRole('option')).toHaveLength(0);
  });

  it('picks the first result on Enter', () => {
    const { setModel } = renderGrouped(providerModels);

    search('gem');
    fireEvent.keyDown(screen.getByRole('textbox', { name: 'Search models' }), {
      key: 'Enter',
    });

    expect(setModel).toHaveBeenCalledWith('google/gemini-flash');
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('keeps the model in use on Enter with nothing typed', () => {
    const { setModel } = renderGrouped(providerModels, 'google/gemini-flash');

    fireEvent.keyDown(screen.getByRole('textbox', { name: 'Search models' }), {
      key: 'Enter',
    });

    expect(setModel).not.toHaveBeenCalled();
    expect(screen.getByRole('listbox')).toBeInTheDocument();
  });

  it('moves from the field into the list with ArrowDown', () => {
    renderGrouped(providerModels, 'google/gemini-flash');

    fireEvent.keyDown(screen.getByRole('textbox', { name: 'Search models' }), {
      key: 'ArrowDown',
    });

    expect(document.activeElement).toBe(
      screen.getByRole('button', { name: 'Gemini Flash' }),
    );
  });

  it('moves to the first result with ArrowDown while searching', () => {
    renderGrouped(providerModels, 'openrouter/gemma-3');

    search('gem');
    fireEvent.keyDown(screen.getByRole('textbox', { name: 'Search models' }), {
      key: 'ArrowDown',
    });

    expect(document.activeElement).toBe(
      screen.getByRole('button', { name: 'Gemini Flash' }),
    );
  });

  it('moves from the first option back to the field with ArrowUp', () => {
    renderGrouped(providerModels);
    const field = screen.getByRole('textbox', { name: 'Search models' });

    search('gem');
    fireEvent.keyDown(field, { key: 'ArrowDown' });
    fireEvent.keyDown(document.activeElement as HTMLElement, {
      key: 'ArrowUp',
    });

    expect(document.activeElement).toBe(field);
  });

  it('keeps the focus in the field when a search is cleared after Other models was open', () => {
    renderGrouped(providerModels);
    const field = screen.getByRole('textbox', { name: 'Search models' });

    fireEvent.click(screen.getByText('Other models'));
    field.focus();
    search('g');
    search('');

    expect(document.activeElement).toBe(field);
    expect(screen.queryByRole('listbox', { name: 'Other models' })).toBeNull();
  });

  it('starts empty each time the menu opens', () => {
    renderGrouped(providerModels);
    search('gem');

    const trigger = screen.getByRole('button', { name: 'Model' });
    fireEvent.click(trigger);
    fireEvent.click(trigger);

    expect(screen.getByRole('textbox', { name: 'Search models' })).toHaveValue(
      '',
    );
  });

  it('is not shown with fewer than 15 models', () => {
    renderGrouped(providerModels.slice(1));

    expect(screen.queryByRole('textbox', { name: 'Search models' })).toBeNull();
  });
});

// Until the session says which model it is on, no model is named, and the toolbar keeps its layout.
describe('ChatInput model selector before the model is known', () => {
  it('stays in place, disabled, with no model named', () => {
    render(
      <ChatInput
        isStreaming={false}
        canCompose
        onSend={vi.fn()}
        onStop={vi.fn()}
        models={[
          { id: 'opus', name: 'Opus 5' },
          { id: 'fable', name: 'Fable 5' },
        ]}
        setModel={vi.fn()}
        modes={[{ id: 'build', name: 'Build' }]}
        currentModeId="build"
        setMode={vi.fn()}
      />,
    );

    const trigger = screen.getByRole('button', { name: 'Model' });
    expect(trigger).toBeDisabled();
    expect(trigger).toHaveTextContent('Model');
    expect(screen.queryByText('Opus 5')).toBeNull();
  });

  it('opens with no model named when the session could not report its own', () => {
    render(
      <ChatInput
        isStreaming={false}
        canCompose
        onSend={vi.fn()}
        onStop={vi.fn()}
        models={[{ id: 'opus', name: 'Opus 5' }]}
        modelUnreadable
        setModel={vi.fn()}
        modes={[]}
        setMode={vi.fn()}
      />,
    );

    const trigger = screen.getByRole('button', { name: 'Model' });
    expect(trigger).toBeEnabled();
    fireEvent.click(trigger);
    expect(screen.getByText('Opus 5')).toBeInTheDocument();
  });
});

describe('ChatInput mode menu', () => {
  it('capitalises mode names the agent sends in lower case', () => {
    render(
      <ChatInput
        isStreaming={false}
        canCompose
        onSend={vi.fn()}
        onStop={vi.fn()}
        models={[]}
        setModel={vi.fn()}
        modes={[
          { id: 'build', name: 'build' },
          { id: 'plan', name: 'plan' },
        ]}
        currentModeId="build"
        setMode={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Mode' }));

    expect(screen.getAllByText('Build').length).toBeGreaterThan(0);
    expect(screen.getByText('Plan')).toBeInTheDocument();
    expect(screen.queryByText('build')).toBeNull();
  });
});
