import { useId } from 'react';
import {
  Keyboard,
  Menu,
  MenuItem,
  MenuSection,
  MenuTrigger,
  Popover,
  Separator,
} from 'react-aria-components';

import { ContextMenuScrollArea } from '../code-editor/sub-components/ContextMenuScrollArea';
import styles from './default-context-menu.module.scss';
import { EditorContextMenuProps } from './editorComponents.type';
import { EditorContextMenuArea } from './EditorContextMenuArea';

const DefaultContextMenu: React.FC<EditorContextMenuProps> = ({
  children,
  label,
  sections,
  onAction,
  onOpenChange,
}: EditorContextMenuProps) => {
  const labelId = useId();

  return (
    <MenuTrigger trigger="contextMenu" onOpenChange={onOpenChange}>
      <EditorContextMenuArea>{children}</EditorContextMenuArea>
      <Popover className={styles['context-menu']}>
        <span id={labelId} hidden>
          {label}
        </span>
        <ContextMenuScrollArea>
          <Menu
            aria-labelledby={labelId}
            onAction={(key): void => onAction(String(key))}
            className={styles['context-menu-list']}
          >
            {sections.map((section, sectionIndex) => (
              <MenuSection key={section.id} id={section.id}>
                {sectionIndex > 0 && (
                  <Separator className={styles['context-menu-separator']} />
                )}
                {section.items.map((item) => (
                  <MenuItem
                    key={item.id}
                    id={item.id}
                    textValue={item.label}
                    isDisabled={item.isDisabled}
                    className={styles['context-menu-item']}
                  >
                    {item.label}
                    {item.shortcut && <Keyboard>{item.shortcut}</Keyboard>}
                  </MenuItem>
                ))}
              </MenuSection>
            ))}
          </Menu>
        </ContextMenuScrollArea>
      </Popover>
    </MenuTrigger>
  );
};

export default DefaultContextMenu;
