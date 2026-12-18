import { describe, expect, it } from 'vitest';

import { ADD_PROVIDER_ID, modelMenuItems, OTHER_MODELS_ID } from './modelMenu';

const sonnet = {
  id: 'anthropic/claude-sonnet',
  name: 'Anthropic/Claude Sonnet',
};
const gemini = { id: 'google/gemini-flash', name: 'Google/Gemini Flash' };
const pickle = {
  id: 'opencode/big-pickle',
  name: 'OpenCode/Big Pickle',
  free: true,
};
const beam = {
  id: 'opencode/beam-free',
  name: 'OpenCode/Beam Free',
  free: true,
};

const labels = {
  otherModels: 'Other models',
  freeModels: 'OpenCode free models',
  addProvider: { name: 'Add provider', hint: 'Opens Settings' },
};

const rows = (
  models: { id: string; name: string; free?: boolean }[],
  query: string,
  grouped = true,
): { id: string; groupLabel?: string }[] =>
  modelMenuItems({
    models,
    providerNames: grouped ? {} : undefined,
    query,
    otherModelsOpen: false,
    labels,
  }).items.map(({ id, groupLabel }) => ({ id, groupLabel }));

describe('modelMenuItems', () => {
  it('puts the free models behind Other models, then Add provider', () => {
    const { items, otherModels } = modelMenuItems({
      models: [sonnet, gemini, pickle],
      providerNames: {},
      query: '',
      otherModelsOpen: false,
      labels,
    });

    expect(items.map((item) => item.id)).toEqual([
      sonnet.id,
      gemini.id,
      OTHER_MODELS_ID,
      ADD_PROVIDER_ID,
    ]);
    expect(otherModels).toEqual([pickle]);
  });

  it('lists the matching free models as the last group of a search, with no Other models or Add provider', () => {
    expect(rows([sonnet, gemini, pickle, beam], ' e ')).toEqual([
      { id: sonnet.id, groupLabel: 'Anthropic' },
      { id: gemini.id, groupLabel: 'Google' },
      { id: pickle.id, groupLabel: 'OpenCode free models' },
      { id: beam.id, groupLabel: undefined },
    ]);
  });

  it('labels the free results only when the menu has provider groups', () => {
    expect(rows([pickle, beam], 'pickle')).toEqual([
      { id: pickle.id, groupLabel: undefined },
    ]);
  });

  it('returns no rows when nothing matches', () => {
    expect(rows([sonnet, pickle], 'gpt-9')).toEqual([]);
  });

  it('filters a menu with no provider groups as one list, with no Add provider', () => {
    expect(rows([sonnet, gemini, pickle], 'son', false)).toEqual([
      { id: sonnet.id, groupLabel: undefined },
    ]);
  });
});
