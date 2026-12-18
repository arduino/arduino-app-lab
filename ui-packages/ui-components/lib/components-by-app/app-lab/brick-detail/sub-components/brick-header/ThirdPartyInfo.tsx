import { InfoIconI } from '@cloud-editor-mono/images/assets/icons';
import { FC, KeyboardEvent, useRef } from 'react';

import { useI18n } from '../../../../../i18n/useI18n';
import { useTooltip } from '../../../essential/tooltip';
import { messages } from '../../messages';
import styles from './third-party-info.module.scss';

export const ThirdPartyInfo: FC = () => {
  const { formatMessage } = useI18n();
  const title = formatMessage(messages.thirdPartyTitle);
  // Set between pointer down and focus, so a click that also focuses the
  // button toggles the popover once instead of opening and closing it.
  const isPointerFocus = useRef(false);
  const {
    props: tooltipProps,
    renderTooltip,
    setShowTooltip,
    isTooltipVisible,
  } = useTooltip({
    title,
    content: formatMessage(messages.thirdPartyDescription),
    variant: 'card',
  });
  // The hook opens on hover only; the button adds keyboard focus.
  const { 'aria-describedby': describedBy, ...triggerProps } = tooltipProps;

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>): void => {
    if (event.key === 'Escape') {
      setShowTooltip(false);
    }
  };

  return (
    <div {...triggerProps} className={styles['trigger']}>
      <button
        type="button"
        className={styles['button']}
        aria-label={title}
        aria-describedby={describedBy}
        onPointerDown={(): void => {
          isPointerFocus.current = true;
        }}
        onFocus={(): void => {
          if (!isPointerFocus.current) {
            setShowTooltip(true);
          }
        }}
        onClick={(): void => {
          isPointerFocus.current = false;
          setShowTooltip(!isTooltipVisible);
        }}
        onBlur={(): void => setShowTooltip(false)}
        onKeyDown={onKeyDown}
      >
        <InfoIconI aria-hidden="true" />
      </button>
      {renderTooltip(styles['popover'])}
    </div>
  );
};
