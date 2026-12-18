import type { NullableRef } from '@cloud-editor-mono/ui-components/lib/common/react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';

import { markStuckGroupLabels } from './utils/markStuckGroupLabels';
import { focusInto, onArrowKeys, optionButtons } from './utils/pickerFocus';
import { submenuPosition } from './utils/submenuPosition';
import { usePickerDismiss } from './utils/usePickerDismiss';
import { usePickerScroll } from './utils/usePickerScroll';

interface PickerLogicParams {
  isOpen: boolean;
  onClose: VoidFunction;
  // The search field's value, when the Picker has one.
  query?: string;
  groupLabelClass: string;
}

export interface PickerLogic {
  rootRef: NullableRef<HTMLDivElement>;
  menu: HTMLUListElement | null;
  setMenu: (menu: HTMLUListElement | null) => void;
  expandedRow: HTMLElement | null;
  setExpandedRow: (row: HTMLElement | null) => void;
  submenuRef: NullableRef<HTMLUListElement>;
  searchRef: NullableRef<HTMLInputElement>;
  onSearchKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  onListKeyDown: (e: React.KeyboardEvent<HTMLElement>) => void;
  onListScroll: (e: React.UIEvent<HTMLElement>) => void;
  enterSubmenu: VoidFunction;
}

export const usePickerLogic = ({
  isOpen,
  onClose,
  query,
  groupLabelClass,
}: PickerLogicParams): PickerLogic => {
  const rootRef = useRef<HTMLDivElement>(null);
  const submenuRef = useRef<HTMLUListElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  // State, not refs: the second level renders once both elements exist.
  const [menu, setMenu] = useState<HTMLUListElement | null>(null);
  const [expandedRow, setExpandedRow] = useState<HTMLElement | null>(null);

  usePickerDismiss(isOpen, rootRef, onClose, submenuRef);
  usePickerScroll(menu, query, groupLabelClass);

  // Every render: opening, scrolling to the selected option and a new search all move the labels.
  useLayoutEffect(() => {
    if (menu) {
      markStuckGroupLabels(menu, groupLabelClass);
    }
  });

  const onListScroll = (e: React.UIEvent<HTMLElement>): void =>
    markStuckGroupLabels(e.currentTarget, groupLabelClass);

  const onSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>): void => {
    if (!menu) {
      return;
    }
    const searching = Boolean(query?.trim());
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      // While searching, the first result: the one Enter picks.
      if (searching) {
        optionButtons(menu)[0]?.focus();
      } else {
        focusInto(menu);
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      // With nothing typed, the first option is not a result: the selection stays.
      if (searching) {
        optionButtons(menu)[0]?.click();
      }
    }
  };

  // With a search field, ArrowUp on the first option goes back to the field instead of wrapping.
  const onListKeyDown = (e: React.KeyboardEvent<HTMLElement>): void => {
    if (
      e.key === 'ArrowUp' &&
      searchRef.current &&
      document.activeElement === optionButtons(e.currentTarget)[0]
    ) {
      e.preventDefault();
      searchRef.current.focus();
      return;
    }
    onArrowKeys(e);
  };

  const enterSubmenu = (): void => {
    if (submenuRef.current) {
      focusInto(submenuRef.current);
    }
  };

  return {
    rootRef,
    menu,
    setMenu,
    expandedRow,
    setExpandedRow,
    submenuRef,
    searchRef,
    onSearchKeyDown,
    onListKeyDown,
    onListScroll,
    enterSubmenu,
  };
};

interface PickerSubmenuLogicParams {
  menu: HTMLElement;
  row: HTMLElement;
  submenuRef: NullableRef<HTMLUListElement>;
  // Re-measured when they change: the list's own size decides where it fits.
  items: unknown[];
  onClose: VoidFunction;
  groupLabelClass: string;
}

export interface PickerSubmenuLogic {
  position?: { top: number; left: number };
  // Back to the row it opened from, and only this level closes.
  closeToRow: VoidFunction;
  onListScroll: (e: React.UIEvent<HTMLElement>) => void;
}

export const usePickerSubmenuLogic = ({
  menu,
  row,
  submenuRef,
  items,
  onClose,
  groupLabelClass,
}: PickerSubmenuLogicParams): PickerSubmenuLogic => {
  // Held in a ref so a caller's inline callback doesn't re-bind the listener on every render.
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const focusedRef = useRef(false);
  const [position, setPosition] = useState<{ top: number; left: number }>();

  // Portaled to the body, it sits last in the tab order: focus moves into it once it is placed, where it can take focus.
  useEffect(() => {
    const list = submenuRef.current;
    if (!position || !list || focusedRef.current) {
      return;
    }
    focusedRef.current = true;
    focusInto(list);
  }, [position, submenuRef]);

  // Measured before paint, and again on resize.
  useLayoutEffect(() => {
    const place = (): void => {
      const el = submenuRef.current;
      if (!el) {
        return;
      }
      setPosition(
        submenuPosition(
          {
            menu: menu.getBoundingClientRect(),
            row: row.getBoundingClientRect(),
          },
          { width: el.offsetWidth, height: el.offsetHeight },
          window.innerHeight,
        ),
      );
    };

    const close = (): void => onCloseRef.current();

    place();
    if (submenuRef.current) {
      markStuckGroupLabels(submenuRef.current, groupLabelClass);
    }
    menu.addEventListener('scroll', close);
    window.addEventListener('resize', place);
    return (): void => {
      menu.removeEventListener('scroll', close);
      window.removeEventListener('resize', place);
    };
  }, [menu, row, submenuRef, items, groupLabelClass]);

  const closeToRow = (): void => {
    row.querySelector<HTMLElement>('button')?.focus();
    onCloseRef.current();
  };

  const onListScroll = (e: React.UIEvent<HTMLElement>): void =>
    markStuckGroupLabels(e.currentTarget, groupLabelClass);

  return { position, closeToRow, onListScroll };
};
