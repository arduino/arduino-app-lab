import { Checkmark } from '@cloud-editor-mono/images/assets/icons';
import { SketchLibrary } from '@cloud-editor-mono/infrastructure';
import clsx from 'clsx';
import { ReactElement, useState } from 'react';

import { useI18n } from '../../../../../../../i18n/useI18n';
import { XXSmall } from '../../../../../../../typography';
import {
  Button,
  ButtonSize,
  ButtonVariant,
} from '../../../../../essential/button';
import { Select } from '../../../../../essential/select';
import { messages } from '../../../../messages';
import styles from '../editor-sketch-libraries-panel.module.scss';
import type { EditorSketchLibrariesPanelLogic } from '../EditorSketchLibrariesPanel';
import { CoreLibraryBadge, useCoreLibraryText } from './CoreLibraryBadge';
import {
  getLibraryAction,
  getVersionItems,
  LIBRARY_ACTIONS,
} from './libraryActions';
import { SketchLibraryMeta } from './SketchLibraryMeta';

// Some core libraries list no website in the catalogue.
const CORE_LIBRARY_FALLBACK_URL = 'https://docs.arduino.cc/libraries/';

// The catalogue website of a core library is empty or a generic page, so
// these links replace it. Keyed by library name.
const CORE_LIBRARY_URLS: Readonly<Record<string, string>> = {
  SPI: 'https://docs.arduino.cc/language-reference/en/functions/communication/SPI/',
  Wire: 'https://docs.arduino.cc/language-reference/en/functions/communication/wire/',
  SocketWrapper:
    'https://github.com/arduino/ArduinoCore-mbed/blob/main/libraries/SocketWrapper/src/MbedClient.h',
  Arduino_LED_Matrix: CORE_LIBRARY_FALLBACK_URL,
  Arduino_RouterBridge:
    'https://docs.arduino.cc/libraries/arduino_routerbridge/',
  Arduino_RPClite: 'https://docs.arduino.cc/libraries/arduino_rpclite/',
  Camera: CORE_LIBRARY_FALLBACK_URL,
  Portenta_SDRAM: CORE_LIBRARY_FALLBACK_URL,
  ea_malloc: CORE_LIBRARY_FALLBACK_URL,
};

function getCoreLibraryUrl(
  name: string | undefined,
  website: string | undefined,
): string {
  const curatedUrl = name ? CORE_LIBRARY_URLS[name] : undefined;
  return curatedUrl || website || CORE_LIBRARY_FALLBACK_URL;
}

export interface LibraryToRemove {
  id: string;
  name: string;
  version: string;
}

export interface SketchLibraryRowProps {
  library: SketchLibrary;
  state: ReturnType<EditorSketchLibrariesPanelLogic>;
  isReadOnly: boolean;
  boardType?: string;
  onRemoveLibrary: (library: LibraryToRemove) => void;
}

export function SketchLibraryRow({
  library,
  state,
  isReadOnly,
  boardType,
  onRemoveLibrary,
}: SketchLibraryRowProps): ReactElement {
  const { id, name, author, sentence, releases, website } = library;
  const {
    appLibrariesById,
    coreLibraryIds,
    installingLibraryId,
    deletingLibraryId,
    addSketchLibrary,
    openExternalLink,
  } = state;
  const installedVersion = appLibrariesById[id ?? ''];
  const [version, setVersion] = useState<string | undefined>(installedVersion);
  const [isVersionMenuOpen, setIsVersionMenuOpen] = useState(false);
  const { formatMessage } = useI18n();
  const isCore = !!id && coreLibraryIds.has(id);
  const coreLibraryText = useCoreLibraryText(boardType);
  // Some libraries ship with no sentence in their metadata.
  const fallbackDescription = isCore
    ? coreLibraryText
    : formatMessage(messages.libraryNoDescription);
  const description = sentence || fallbackDescription;
  const moreInfoUrl = isCore ? getCoreLibraryUrl(name, website) : website;
  const shownAuthor = isCore ? undefined : author;
  const isPending = installingLibraryId === id;
  // The add and delete mutations track one library each, so a second request
  // would hide the first one's progress.
  const isAnyLibraryPending = !!installingLibraryId || !!deletingLibraryId;
  const action = getLibraryAction(installedVersion, version);
  const isRemoving = action === 'remove';
  const {
    label: actionLabel,
    pendingLabel,
    name: actionName,
    appearance,
  } = LIBRARY_ACTIONS[action];
  const canAct = !isReadOnly && !isAnyLibraryPending && !isCore && !!id;
  const buttonLabel = isPending && pendingLabel ? pendingLabel : actionLabel;
  const versionItems = getVersionItems(releases, installedVersion);
  const selectedVersion = version ?? versionItems[0]?.id ?? null;

  const onAction = (): void => {
    if (!canAct || !id) {
      return;
    }
    if (isRemoving) {
      onRemoveLibrary({ id, name: name ?? id, version: installedVersion });
      return;
    }
    // An untouched selector uses the API's latest release, as the existing library flow does.
    addSketchLibrary(id, version);
  };
  // A picked version applies only when Switch or Install is clicked. Moving
  // into the open version menu can count as leaving the row, so the menu
  // blocks the reset.
  const resetVersion = (): void => {
    if (isVersionMenuOpen || isPending) {
      return;
    }
    setVersion(installedVersion);
  };
  return (
    <div className={styles['library-row']} onPointerLeave={resetVersion}>
      <div className={styles['library-name']}>
        <XXSmall semibold className={styles['truncate']}>
          {name}
        </XXSmall>
        {isCore && <CoreLibraryBadge boardType={boardType} />}
      </div>
      <XXSmall className={styles['library-description']}>{description}</XXSmall>
      <SketchLibraryMeta
        author={shownAuthor}
        website={moreInfoUrl}
        onOpenLink={openExternalLink}
      />
      <div className={styles['library-actions']}>
        {isCore ? (
          <span className={styles['installed-version']}>
            <Checkmark aria-hidden="true" />
            {installedVersion}
          </span>
        ) : (
          <>
            {installedVersion && (
              // The version picker announces the same version.
              <span
                aria-hidden="true"
                className={clsx(
                  styles['installed-version'],
                  styles['rest-status'],
                )}
              >
                <Checkmark />
                {installedVersion}
              </span>
            )}
            <div className={styles['library-controls']}>
              <Select
                size="small"
                className={styles['library-version']}
                popoverClassName={styles['version-menu']}
                menuTitle={formatMessage(messages.versionMenuTitle)}
                aria-label={formatMessage(messages.libraryVersion, { name })}
                value={selectedVersion}
                isDisabled={!canAct}
                onOpenChange={setIsVersionMenuOpen}
                items={versionItems}
                onChange={(key): void =>
                  setVersion(key === null ? undefined : String(key))
                }
              />
              <Button
                size={ButtonSize.XXSmall}
                variant={ButtonVariant.Secondary}
                appearance={appearance}
                aria-label={formatMessage(actionName, { name, version })}
                onClick={onAction}
                loading={isPending}
                disabled={!canAct}
              >
                {formatMessage(buttonLabel)}
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
