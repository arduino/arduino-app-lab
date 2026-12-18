import clsx from 'clsx';

import { ArrowDown } from '../assets/icons';
import { browserClipboard } from '../code-editor/browserClipboard';
import { getShortcutCommand } from '../common/utils';
import { ContextMenuItemIds } from '../context-menu/contextMenu.type';
import {
  contextMenuMessages,
  messages as contextMenuTranslations,
} from '../context-menu/messages';
import { useEditorComponents } from '../editor-components';
import { IconButton } from '../essential/icon-button';
import { useI18n } from '../i18n/useI18n';
import { XSmall } from '../typography';
import styles from './console.module.scss';
import { ConsoleProps } from './Console.type';
import { useConsoleContextMenu } from './hooks/useConsoleContextMenu';
import { messages as translations } from './messages';

const Console: React.FC<ConsoleProps> = ({
  view,
  classes,
  clipboard = browserClipboard,
  overlay,
}: ConsoleProps) => {
  const {
    rootRef: codeMirrorRef,
    lastLineIsVisible,
    scrollToBottom,
    viewInstance,
  } = view;
  const { formatMessage } = useI18n();
  const { ContextMenu } = useEditorComponents();

  const { containerRef, clickHandlers, disabledKeys, setIsOpen } =
    useConsoleContextMenu(viewInstance, clipboard);

  const shortcutCommand = getShortcutCommand();

  const menuItems = [
    {
      id: ContextMenuItemIds.Copy,
      label: formatMessage(contextMenuTranslations[ContextMenuItemIds.Copy]),
      shortcut: `${shortcutCommand}C`,
    },
    {
      id: ContextMenuItemIds.SelectAll,
      label: formatMessage(
        contextMenuTranslations[ContextMenuItemIds.SelectAll],
      ),
      shortcut: `${shortcutCommand}A`,
    },
  ];

  return (
    <div
      ref={containerRef}
      className={clsx(styles['serial-monitor-contents'], classes?.wrapper)}
    >
      <ContextMenu
        label={formatMessage(contextMenuMessages.consoleActions)}
        sections={[
          {
            id: 'console',
            items: menuItems.map((item) => ({
              ...item,
              isDisabled: disabledKeys.includes(item.id),
            })),
          },
        ]}
        onAction={(id): void => {
          void clickHandlers[id as ContextMenuItemIds]?.();
        }}
        onOpenChange={setIsOpen}
      >
        <div className={classes?.trigger}>
          {overlay}
          <div
            id="code-mirror-wrapper"
            className={classes?.content}
            ref={codeMirrorRef}
          />
          {lastLineIsVisible === false && (
            <IconButton
              onPress={scrollToBottom}
              label={formatMessage(translations.viewNewData)}
              Icon={ArrowDown}
              classes={{
                button: clsx(
                  styles['serial-monitor-scroll-down'],
                  classes?.viewNewDataButton,
                ),
              }}
            >
              <XSmall>{formatMessage(translations.viewNewData)}</XSmall>
            </IconButton>
          )}
        </div>
      </ContextMenu>
    </div>
  );
};

export default Console;
