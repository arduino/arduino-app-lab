import { forwardRef, HTMLAttributes, useContext } from 'react';
import { mergeProps, PressProps, useObjectRef, usePress } from 'react-aria';
import { RootMenuTriggerStateContext } from 'react-aria-components';

export type ContextMenuAreaProps = HTMLAttributes<HTMLDivElement> &
  Omit<PressProps, 'onClick'>;

export const ContextMenuArea = forwardRef<HTMLDivElement, ContextMenuAreaProps>(
  ({ onClick, ...props }, ref) => {
    const objectRef = useObjectRef(ref);
    const { pressProps } = usePress({ ...props, ref: objectRef });
    const menuState = useContext(RootMenuTriggerStateContext);

    return (
      <div
        {...mergeProps(pressProps, { onClick })}
        data-open={menuState?.isOpen || undefined}
        ref={objectRef}
      />
    );
  },
);

ContextMenuArea.displayName = 'ContextMenuArea';
