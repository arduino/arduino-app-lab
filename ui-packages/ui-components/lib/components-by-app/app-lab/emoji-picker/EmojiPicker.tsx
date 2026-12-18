import clsx from 'clsx';
import EmojiPickerReact, {
  SkinTones,
  SuggestionMode,
  Theme,
} from 'emoji-picker-react';
import { Button, Dialog, DialogTrigger } from 'react-aria-components';

import { useI18n } from '../../../i18n/useI18n';
import { Popover } from '../essential/popover';
import styles from './emoji-picker.module.scss';
import { messages } from './messages';
import { EmojiPreview } from './sub-components/EmojiPreview';

interface EmojiPickerProps {
  value?: string;
  onChange: (emoji: string) => void;
  className?: string;
}

const EmojiPicker: React.FC<EmojiPickerProps> = ({
  value,
  onChange,
  className,
}: EmojiPickerProps) => {
  const { formatMessage } = useI18n();

  return (
    <DialogTrigger>
      <Button
        aria-label={formatMessage(messages.triggerLabel)}
        className={clsx(styles['emoji-picker-button'], className)}
      >
        {value && <EmojiPreview value={value} />}
      </Button>
      <Popover showArrow offset={8} className={styles['popover']}>
        <Dialog className={styles['dialog']}>
          {({ close }): React.ReactNode => (
            <EmojiPickerReact
              open
              height={200}
              width={280}
              className={styles['emoji-picker']}
              onEmojiClick={({ emoji }): void => {
                onChange(emoji);
                close();
              }}
              previewConfig={{
                showPreview: false,
              }}
              lazyLoadEmojis
              suggestedEmojisMode={SuggestionMode.RECENT}
              skinTonesDisabled
              allowExpandReactions={false}
              defaultSkinTone={SkinTones.NEUTRAL}
              theme={Theme.DARK}
              searchDisabled
              getEmojiUrl={(unified): string => `/emoji-assets/${unified}`}
            />
          )}
        </Dialog>
      </Popover>
    </DialogTrigger>
  );
};

export default EmojiPicker;
