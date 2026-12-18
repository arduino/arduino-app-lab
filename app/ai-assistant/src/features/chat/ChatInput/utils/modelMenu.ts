import { AgentModel } from '../../../../services';

// ACP advertises only aliases; the resolved version is in the option description ("Version · tagline").
// Show "name — version" — cut at the first " · "-style separator (glyph-agnostic: any " <punct> ").
// OpenCode names a model after its provider too ("GitHub Copilot/GPT-5"); the menu groups by provider instead.
export const modelLabel = (model: AgentModel): string => {
  const name = model.id.includes('/')
    ? model.name.slice(model.name.indexOf('/') + 1)
    : model.name;
  const version = model.description?.split(/\s[^\w\s]+\s/)[0]?.trim();
  return version ? `${name} — ${version}` : name;
};

export interface ModelGroup {
  providerId: string;
  // The provider's name from the credentials, else the one in front of its model names, else its id.
  label: string;
  models: AgentModel[];
}

export interface ModelMenu {
  // One per connected provider, in the order the engine lists their models.
  groups: ModelGroup[];
  // Free models on the first level: all of them, when no provider is connected.
  freeModels: AgentModel[];
  // Free models behind "Other models": all of them, when a provider is connected.
  otherModels: AgentModel[];
}

// The engine's model ids are "provider/model".
const providerOf = (model: AgentModel): string => model.id.split('/')[0];

// The provider as the engine names it in front of the model ("Google/Nano Banana 2"), until the credentials name it.
const providerInName = (model: AgentModel): string | undefined => {
  const slash = model.name.indexOf('/');
  return slash > 0 ? model.name.slice(0, slash) : undefined;
};

export const modelMenu = (
  models: AgentModel[],
  providerNames: Record<string, string>,
): ModelMenu => {
  const groups: ModelGroup[] = [];
  const free: AgentModel[] = [];
  for (const model of models) {
    if (model.free) {
      free.push(model);
      continue;
    }
    const providerId = providerOf(model);
    const group = groups.find((g) => g.providerId === providerId);
    if (group) {
      group.models.push(model);
    } else {
      groups.push({
        providerId,
        label: providerNames[providerId] ?? providerInName(model) ?? providerId,
        models: [model],
      });
    }
  }

  return groups.length > 0
    ? { groups, freeModels: [], otherModels: free }
    : { groups, freeModels: free, otherModels: [] };
};

// Below this many models the menu has no search field: the whole list fits on screen.
export const SEARCH_MIN_MODELS = 15;

// Not model ids: the engine's ids are "provider/model".
export const ADD_PROVIDER_ID = 'add-provider';
export const OTHER_MODELS_ID = 'other-models';

export type ModelMenuItem = AgentModel & {
  hint?: string;
  dividerAfter?: boolean;
  groupLabel?: string;
  submenu?: boolean;
  expanded?: boolean;
};

export interface ModelMenuLabels {
  otherModels: string;
  // Labels the free models: at the top of Other models, and as the last group of a search.
  freeModels?: string;
  // Given, the menu ends with a row that opens the provider settings.
  addProvider?: { name: string; hint: string };
}

interface ModelMenuItemsParams {
  models: AgentModel[];
  // Absent, the menu is the engine's list as it comes, with no groups.
  providerNames?: Record<string, string>;
  query: string;
  otherModelsOpen: boolean;
  labels: ModelMenuLabels;
}

export interface ModelMenuItems {
  items: ModelMenuItem[];
  // The second level, empty when there is none.
  otherModels: AgentModel[];
}

const withGroupLabel = (
  models: AgentModel[],
  groupLabel?: string,
): ModelMenuItem[] =>
  models.map((model, i) =>
    i === 0 && groupLabel ? { ...model, groupLabel } : model,
  );

const groupRows = (groups: ModelGroup[]): ModelMenuItem[] =>
  groups.flatMap((group) => withGroupLabel(group.models, group.label));

const matches = (model: AgentModel, query: string): boolean =>
  modelLabel(model).toLowerCase().includes(query);

// While searching, the free models behind Other models are results too: the last group, on the first level.
const searchRows = (
  models: AgentModel[],
  providerNames: Record<string, string>,
  query: string,
  freeModelsLabel: string | undefined,
): ModelMenuItem[] => {
  const found = modelMenu(
    models.filter((model) => matches(model, query)),
    providerNames,
  );
  const hasGroups = modelMenu(models, providerNames).groups.length > 0;
  return [
    ...groupRows(found.groups),
    ...withGroupLabel(
      [...found.freeModels, ...found.otherModels],
      hasGroups ? freeModelsLabel : undefined,
    ),
  ];
};

const withAddProvider = (
  rows: ModelMenuItem[],
  addProvider: ModelMenuLabels['addProvider'],
): ModelMenuItem[] =>
  addProvider && rows.length > 0
    ? [
        ...rows.slice(0, -1),
        { ...rows[rows.length - 1], dividerAfter: true },
        { id: ADD_PROVIDER_ID, ...addProvider },
      ]
    : rows;

export const modelMenuItems = ({
  models,
  providerNames,
  query,
  otherModelsOpen,
  labels,
}: ModelMenuItemsParams): ModelMenuItems => {
  const search = query.trim().toLowerCase();
  if (!providerNames) {
    return {
      items: search
        ? models.filter((model) => matches(model, search))
        : withAddProvider(models, labels.addProvider),
      otherModels: [],
    };
  }

  if (search) {
    return {
      items: searchRows(models, providerNames, search, labels.freeModels),
      otherModels: [],
    };
  }

  const menu = modelMenu(models, providerNames);
  const rows: ModelMenuItem[] = [
    ...groupRows(menu.groups),
    ...menu.freeModels,
    ...(menu.otherModels.length > 0
      ? [
          {
            id: OTHER_MODELS_ID,
            name: labels.otherModels,
            submenu: true,
            expanded: otherModelsOpen,
          },
        ]
      : []),
  ];
  return {
    items: withAddProvider(rows, labels.addProvider),
    otherModels: menu.otherModels,
  };
};
