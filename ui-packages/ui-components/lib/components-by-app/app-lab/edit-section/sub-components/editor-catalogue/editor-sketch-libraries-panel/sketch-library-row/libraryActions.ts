import { SketchLibrary } from '@cloud-editor-mono/infrastructure';
import { MessageDescriptor } from 'react-intl';

import { ButtonAppearance } from '../../../../../essential/button';
import { messages } from '../../../../messages';

export type LibraryAction = 'install' | 'remove' | 'switch';

export const LIBRARY_ACTIONS: Record<
  LibraryAction,
  {
    label: MessageDescriptor;
    // None for remove: the confirmation dialog shows that progress.
    pendingLabel?: MessageDescriptor;
    name: MessageDescriptor;
    appearance: ButtonAppearance;
  }
> = {
  install: {
    label: messages.installLibrary,
    pendingLabel: messages.installingLibrary,
    name: messages.installNamedItem,
    appearance: ButtonAppearance.LowContrast,
  },
  remove: {
    label: messages.removeLibrary,
    name: messages.removeNamedItem,
    appearance: ButtonAppearance.Destructive,
  },
  switch: {
    label: messages.switchLibraryVersion,
    pendingLabel: messages.switchingLibraryVersion,
    name: messages.switchNamedLibraryVersion,
    appearance: ButtonAppearance.LowContrast,
  },
};

export const getLibraryAction = (
  installedVersion: string | undefined,
  selectedVersion: string | undefined,
): LibraryAction => {
  if (!installedVersion) {
    return 'install';
  }
  return selectedVersion === installedVersion ? 'remove' : 'switch';
};

export const getVersionItems = (
  releases: SketchLibrary['releases'],
  installedVersion?: string,
): { id: string; label: string }[] => {
  // The API can list a release twice, and react-aria throws on a duplicate key.
  const versions = new Set(
    (releases ?? []).flatMap((release) =>
      release.version ? [release.version] : [],
    ),
  );
  const versionItems = [...versions].map((v) => ({ id: v, label: v }));
  const installedVersionIsMissing =
    !!installedVersion &&
    !versionItems.some((item) => item.id === installedVersion);
  if (installedVersionIsMissing) {
    versionItems.unshift({ id: installedVersion, label: installedVersion });
  }
  return versionItems;
};
