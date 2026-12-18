import { BrickRequestError } from '@cloud-editor-mono/infrastructure';

// A running App uses a version: the CLI removes nothing.
export const isBrickInUseError = (error: unknown): boolean =>
  error instanceof BrickRequestError && error.status === 409;

// The versions the failed uninstall removed; [] when the error names none.
export const readUninstalledVersions = (error: unknown): string[] => {
  if (!(error instanceof BrickRequestError)) {
    return [];
  }
  return error.versions ?? [];
};
