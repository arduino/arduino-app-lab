import { Meta } from '@storybook/react-vite';
import { ReactElement } from 'react';
import { DialogTrigger, Pressable } from 'react-aria-components';

import { XSmall, XXSmall } from '../../../../typography';
import { Button, ButtonAppearance, ButtonSize, ButtonVariant } from '../button';
import { Popover, PopoverProps } from './';

export default {
  title: 'App Lab Essential/Popover',
  component: Popover,
  args: {
    placement: 'bottom',
    offset: 8,
    crossOffset: 0,
    shouldFlip: true,
    showArrow: true,
  },
  argTypes: {
    placement: {
      control: 'select',
      options: [
        'top',
        'top start',
        'top end',
        'bottom',
        'bottom start',
        'bottom end',
        'start',
        'end',
      ],
    },
  },
} as Meta<typeof Popover>;

const blockStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '4px',
  width: '237px',
  padding: '4px 12px',
};

const Info = (): ReactElement => (
  <div style={blockStyle}>
    <XSmall bold>Title</XSmall>
    <XXSmall>
      This is a sample paragraph with placeholder text on multiple lines.
    </XXSmall>
  </div>
);

const InfoWithAction = (): ReactElement => (
  <>
    <Info />
    <div style={{ padding: '4px 12px' }}>
      <Button
        variant={ButtonVariant.Tertiary}
        appearance={ButtonAppearance.Action}
        size={ButtonSize.Small}
      >
        Button
      </Button>
    </div>
  </>
);

const PopoverExample = ({ children, ...args }: PopoverProps): ReactElement => (
  <div style={{ padding: '160px 280px' }}>
    <DialogTrigger defaultOpen>
      <Pressable>
        <Button variant={ButtonVariant.Secondary} size={ButtonSize.Small}>
          Open popover
        </Button>
      </Pressable>
      <Popover {...args}>{children}</Popover>
    </DialogTrigger>
  </div>
);

export const Default = {
  render: (args: PopoverProps): ReactElement => (
    <PopoverExample {...args}>
      <Info />
    </PopoverExample>
  ),
};

export const WithAction = {
  render: (args: PopoverProps): ReactElement => (
    <PopoverExample {...args}>
      <InfoWithAction />
    </PopoverExample>
  ),
};
