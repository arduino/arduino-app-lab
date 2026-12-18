import { parse } from 'yaml';

type BrickOptions = { version?: unknown; variables?: unknown };

export interface AppYamlBrick {
  // undefined: not pinned.
  version?: string;
  // As written in app.yaml: no defaults, hidden variables included.
  variables?: Record<string, string>;
}

const readEntry = (
  item: unknown,
): { reference: string; options?: BrickOptions } | undefined => {
  if (typeof item === 'string') {
    return { reference: item };
  }
  if (item && typeof item === 'object') {
    // The CLI rejects an item with no key or with more than one.
    const keys = Object.keys(item);
    if (keys.length !== 1) {
      return undefined;
    }
    const [reference] = keys;
    const options = (item as Record<string, unknown>)[reference];
    return {
      reference,
      options: options && typeof options === 'object' ? options : undefined,
    };
  }
  return undefined;
};

// A scalar as the CLI reads it into a string: `null` and `~` are "", and
// `version: 1.10` is "1.1".
const toCliString = (value: unknown): string => String(value ?? '');

const toVersion = (value: unknown): string | undefined => {
  if (value !== null && typeof value === 'object') {
    return undefined;
  }
  return toCliString(value) || undefined;
};

const toVariables = (value: unknown): Record<string, string> | undefined => {
  if (!value || typeof value !== 'object') {
    return undefined;
  }
  return Object.fromEntries(
    Object.entries(value).map(([name, variable]) => [
      name,
      toCliString(variable),
    ]),
  );
};

// The Brick's entry in app.yaml; undefined when the App does not have it or
// the file does not parse.
export const readAppYamlBrick = (
  appYaml: string,
  brickId: string,
): AppYamlBrick | undefined => {
  let descriptor: unknown;
  try {
    descriptor = parse(appYaml);
  } catch {
    return undefined;
  }
  const bricks = (descriptor as { bricks?: unknown } | null)?.bricks;
  if (!Array.isArray(bricks)) {
    return undefined;
  }
  for (const item of bricks) {
    const entry = readEntry(item);
    if (!entry) {
      continue;
    }
    if (entry.reference === brickId) {
      return {
        version: toVersion(entry.options?.version),
        variables: toVariables(entry.options?.variables),
      };
    }
  }
  return undefined;
};
