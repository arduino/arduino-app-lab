import { ComponentType, FC, ReactNode, SVGProps } from 'react';

/**
 * What the editor needs from an icon button. A host that injects its own
 * button maps these props onto it; the editor passes nothing else.
 */
export interface EditorIconButtonProps {
  /** Accessible name. A host that shows tooltips shows this text. */
  label: string;
  Icon: FC<SVGProps<SVGSVGElement>>;
  onPress?: () => void;
  isDisabled?: boolean;
  /** Set only on buttons that toggle something. */
  isPressed?: boolean;
}

export interface EditorContextMenuItem {
  id: string;
  label: string;
  shortcut?: string;
  isDisabled?: boolean;
}

export interface EditorContextMenuSection {
  id: string;
  items: EditorContextMenuItem[];
}

/**
 * A context menu around an editor area. The host renders `children` inside
 * an element that opens the menu on right-click and does not change layout.
 */
export interface EditorContextMenuProps {
  children: ReactNode;
  /** Accessible name of the menu. */
  label: string;
  sections: EditorContextMenuSection[];
  onAction: (id: string) => void;
  onOpenChange?: (isOpen: boolean) => void;
}

/**
 * Components a host can inject so the editor's controls match the host's own
 * UI. Anything not injected falls back to the package's copy.
 */
export interface EditorComponents {
  IconButton: ComponentType<EditorIconButtonProps>;
  ContextMenu: ComponentType<EditorContextMenuProps>;
}
