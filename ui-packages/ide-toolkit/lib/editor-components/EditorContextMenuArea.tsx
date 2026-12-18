import { ClearPressResponder } from '@react-aria/interactions';
import { ReactNode, useContext, useEffect, useRef } from 'react';
import { usePress } from 'react-aria';
import { RootMenuTriggerStateContext } from 'react-aria-components';

import styles from './editor-context-menu-area.module.scss';

interface EditorContextMenuAreaProps {
  children: ReactNode;
}

export const EditorContextMenuArea = ({
  children,
}: EditorContextMenuAreaProps): React.ReactElement => {
  const ref = useRef<HTMLDivElement>(null);
  const { pressProps } = usePress({ ref });
  const menuState = useContext(RootMenuTriggerStateContext);
  const isOpen = !!menuState?.isOpen;

  useEffect(() => {
    if (!isOpen || !menuState) return;

    const isOnMenu = (event: MouseEvent): boolean =>
      !!(event.target as Element | null)?.closest('[role="menu"]');
    const isInArea = (event: MouseEvent): boolean =>
      document
        .elementsFromPoint(event.clientX, event.clientY)
        .some((element) => ref.current?.contains(element));

    const onMouseDown = (event: MouseEvent): void => {
      if (event.button === 2 && !isOnMenu(event) && isInArea(event)) {
        event.stopPropagation();
      }
    };
    const onContextMenu = (event: MouseEvent): void => {
      if (isOnMenu(event)) {
        event.preventDefault();
        return;
      }
      if (!isInArea(event)) return;
      event.preventDefault();
      const { clientX, clientY } = event;
      menuState.close();
      setTimeout(() =>
        requestAnimationFrame(() =>
          document.elementFromPoint(clientX, clientY)?.dispatchEvent(
            new MouseEvent('contextmenu', {
              bubbles: true,
              cancelable: true,
              clientX,
              clientY,
              button: 2,
            }),
          ),
        ),
      );
    };

    document.addEventListener('mousedown', onMouseDown, true);
    document.addEventListener('contextmenu', onContextMenu, true);
    return (): void => {
      document.removeEventListener('mousedown', onMouseDown, true);
      document.removeEventListener('contextmenu', onContextMenu, true);
    };
  }, [isOpen, menuState]);

  return (
    <div
      ref={ref}
      id={pressProps.id}
      onContextMenu={pressProps.onContextMenu}
      className={styles['editor-context-menu-area']}
    >
      <ClearPressResponder>{children}</ClearPressResponder>
    </div>
  );
};
