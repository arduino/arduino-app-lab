import {
  ContextMenuScrollArea,
  EditorComponents,
  EditorContextMenuArea,
  EditorContextMenuProps,
  EditorIconButtonProps,
} from '@cloud-editor-mono/ide-toolkit/lib/editor-components';
import { useId } from 'react';

import {
  ButtonAppearance,
  ButtonSize,
  ButtonVariant,
} from '../essential/button';
import { IconButton } from '../essential/icon-button';
import {
  Menu,
  MenuItem,
  MenuSection,
  MenuSeparator,
  MenuTrigger,
} from '../essential/menu';

const AppLabEditorIconButton: React.FC<EditorIconButtonProps> = ({
  label,
  Icon,
  onPress,
  isDisabled,
  isPressed,
}: EditorIconButtonProps) => (
  <IconButton
    label={label}
    Icon={Icon}
    size={ButtonSize.XSmall}
    variant={ButtonVariant.Tertiary}
    appearance={ButtonAppearance.LowContrast}
    disabled={isDisabled}
    aria-pressed={isPressed}
    onClick={onPress && ((): void => onPress())}
  />
);

const AppLabEditorContextMenu: React.FC<EditorContextMenuProps> = ({
  children,
  label,
  sections,
  onAction,
  onOpenChange,
}: EditorContextMenuProps) => {
  const labelId = useId();

  return (
    <MenuTrigger
      trigger="contextMenu"
      onOpenChange={onOpenChange}
      footer={
        <span id={labelId} hidden>
          {label}
        </span>
      }
    >
      <EditorContextMenuArea>{children}</EditorContextMenuArea>
      <ContextMenuScrollArea>
        <Menu
          aria-labelledby={labelId}
          size="small"
          onAction={(key): void => onAction(String(key))}
        >
          {sections.map((section, sectionIndex) => (
            <MenuSection key={section.id} id={section.id}>
              {sectionIndex > 0 && <MenuSeparator />}
              {section.items.map((item) => (
                <MenuItem
                  key={item.id}
                  id={item.id}
                  textValue={item.label}
                  shortcut={item.shortcut}
                  isDisabled={item.isDisabled}
                >
                  {item.label}
                </MenuItem>
              ))}
            </MenuSection>
          ))}
        </Menu>
      </ContextMenuScrollArea>
    </MenuTrigger>
  );
};

export const appLabEditorComponents: Partial<EditorComponents> = {
  IconButton: AppLabEditorIconButton,
  ContextMenu: AppLabEditorContextMenu,
};
