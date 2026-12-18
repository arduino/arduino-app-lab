import { CloseX } from '@cloud-editor-mono/images/assets/icons';
import clsx from 'clsx';
import { forwardRef, ReactElement } from 'react';
import { Overlay, useObjectRef } from 'react-aria';
import { PopoverContext } from 'react-aria-components';

import { useI18n } from '../../../i18n/useI18n';
import {
  ButtonAppearance,
  ButtonSize,
  ButtonVariant,
} from '../essential/button';
import { IconButton } from '../essential/icon-button';
import popoverStyles from '../essential/popover/popover.module.scss';
import { messages } from './messages';
import styles from './popover-panel.module.scss';
import { OpenPopoverPanelProps, PopoverPanelProps } from './PopoverPanel.type';
import { usePopoverPanel } from './usePopoverPanel';
import { usePopoverPanelTrigger } from './usePopoverPanelInteractions';

export type { PopoverPanelProps } from './PopoverPanel.type';

export const PopoverPanel = forwardRef<HTMLElement, PopoverPanelProps>(
  (props, forwardedRef) => {
    const panelRef = useObjectRef(forwardedRef);
    const trigger = usePopoverPanelTrigger(props);

    if (!props.isOpen) return null;
    return <OpenPopoverPanel {...props} {...trigger} panelRef={panelRef} />;
  },
);

PopoverPanel.displayName = 'PopoverPanel';

function OpenPopoverPanel({
  status,
  children,
  ...props
}: OpenPopoverPanelProps): ReactElement {
  const { title, panelRef } = props;
  const { formatMessage } = useI18n();
  const { dialogProps, portalContainer, moveProps, resizeProps, closePanel } =
    usePopoverPanel(props);

  return (
    <Overlay portalContainer={portalContainer} disableFocusManagement>
      <section
        {...dialogProps}
        ref={panelRef}
        role="dialog"
        tabIndex={-1}
        data-popover-panel=""
        className={clsx(
          popoverStyles['popover'],
          styles['panel'],
          dialogProps.className,
        )}
      >
        <div className={styles['dialog']}>
          <header className={styles['header']}>
            <div className={styles['title-stack']}>
              {status && <div className={styles['status']}>{status}</div>}
              <h2 className={styles['title']}>{title}</h2>
            </div>
            <button
              {...moveProps}
              type="button"
              aria-label={formatMessage(messages.move, { title })}
              className={styles['move-handle']}
            />
            <IconButton
              classes={{ container: styles['close'] }}
              Icon={CloseX}
              label={formatMessage(messages.close, { title })}
              size={ButtonSize.XXSmall}
              variant={ButtonVariant.Tertiary}
              appearance={ButtonAppearance.LowContrast}
              onClick={closePanel}
            />
          </header>
          <div className={styles['body']}>
            <PopoverContext.Provider value={null}>
              {children}
            </PopoverContext.Provider>
          </div>
          <button
            {...resizeProps}
            type="button"
            aria-label={formatMessage(messages.resize, { title })}
            className={styles['resize-handle']}
          >
            <span aria-hidden="true" />
          </button>
        </div>
      </section>
    </Overlay>
  );
}
