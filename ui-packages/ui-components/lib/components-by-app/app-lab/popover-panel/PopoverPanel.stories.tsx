import { Meta, StoryObj } from '@storybook/react-vite';
import { ReactElement, useState } from 'react';
import { DialogTrigger, Pressable } from 'react-aria-components';
import { defineMessages, FormattedMessage, IntlProvider } from 'react-intl';

import { Checkbox } from '../../../essential/checkbox';
import { useI18n } from '../../../i18n/useI18n';
import { Badge, BadgeSize, BadgeStyle, BadgeVariant } from '../essential/badge';
import { Button, ButtonVariant } from '../essential/button';
import { PopoverPanel, PopoverPanelProps } from './PopoverPanel';
import { PopoverPanelChips } from './PopoverPanelChips';
import { PopoverPanelDescription } from './PopoverPanelDescription';

const storyMessages = defineMessages({
  open: {
    id: 'popoverPanel.story.open',
    defaultMessage: 'Open information panel',
    description: 'Button in the information panel story',
  },
  openModel: {
    id: 'popoverPanel.story.openModel',
    defaultMessage: 'Open {title}',
    description: 'Button opening a model information panel',
  },
  firstModelTitle: {
    id: 'popoverPanel.story.firstModelTitle',
    defaultMessage: 'First model',
    description: 'Title of the first model information panel',
  },
  secondModelTitle: {
    id: 'popoverPanel.story.secondModelTitle',
    defaultMessage: 'Second model',
    description: 'Title of the second model information panel',
  },
  title: {
    id: 'popoverPanel.story.title',
    defaultMessage: 'Panel title',
    description: 'Editable title in the information panel story',
  },
  status: {
    id: 'popoverPanel.story.status',
    defaultMessage: 'In use',
    description: 'Sample status in the information panel header',
  },
  contentSlot: {
    id: 'popoverPanel.story.contentSlot',
    defaultMessage: 'Content slot',
    description:
      'Placeholder for arbitrary content in the information panel story',
  },
  description: {
    id: 'popoverPanel.story.description',
    defaultMessage: 'Description',
    description: 'Description section label in the information panel story',
  },
  content: {
    id: 'popoverPanel.story.content',
    defaultMessage:
      'This description can be expanded to read the full information while the panel header stays visible. The body accepts any React content, including text, metadata and interactive controls.',
    description: 'Sample model description in the information panel story',
  },
  chips: {
    id: 'popoverPanel.story.chips',
    defaultMessage: 'Chips',
    description: 'Chip list label in the information panel story',
  },
  chip: {
    id: 'popoverPanel.story.chip',
    defaultMessage: 'Chip {index}',
    description: 'Sample chip in the information panel story',
  },
  option: {
    id: 'popoverPanel.story.option',
    defaultMessage: 'Enable notifications',
    description: 'Sample interactive content in the information panel story',
  },
});

function PanelStory({
  triggerLabel,
  ...args
}: Omit<PopoverPanelProps, 'isOpen' | 'onOpenChange'> & {
  triggerLabel?: string;
}): ReactElement {
  const { formatMessage } = useI18n();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <DialogTrigger isOpen={isOpen} onOpenChange={setIsOpen}>
      <Pressable>
        <Button variant={ButtonVariant.Secondary}>
          {triggerLabel ?? formatMessage(storyMessages.open)}
        </Button>
      </Pressable>
      <PopoverPanel {...args} isOpen={isOpen} onOpenChange={setIsOpen} />
    </DialogTrigger>
  );
}

function MultiplePanelsStory(args: PopoverPanelProps): ReactElement {
  const { formatMessage } = useI18n();
  const titles = [
    formatMessage(storyMessages.firstModelTitle),
    formatMessage(storyMessages.secondModelTitle),
  ];
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
      {titles.map((title) => (
        <PanelStory
          {...args}
          key={title}
          title={title}
          triggerLabel={formatMessage(storyMessages.openModel, { title })}
        />
      ))}
    </div>
  );
}

function DescriptionContent(): ReactElement {
  const { formatMessage } = useI18n();
  return (
    <PopoverPanelDescription label={formatMessage(storyMessages.description)}>
      {formatMessage(storyMessages.content).repeat(15)}
    </PopoverPanelDescription>
  );
}

function ChipsContent(): ReactElement {
  const { formatMessage } = useI18n();
  const chips = Array.from({ length: 20 }, (_, index) =>
    formatMessage(storyMessages.chip, { index: index + 1 }),
  );
  return (
    <PopoverPanelChips
      label={formatMessage(storyMessages.chips)}
      chips={chips}
    />
  );
}

export default {
  title: 'App Lab/Popover Panel',
  component: PopoverPanel,
  tags: ['autodocs'],
  args: {
    title: storyMessages.title.defaultMessage,
    placement: 'bottom start',
    children: (
      <div style={{ padding: '4px 12px' }}>
        <FormattedMessage {...storyMessages.contentSlot} />
      </div>
    ),
  },
  argTypes: {
    title: {
      control: 'text',
      description: 'Full panel title. Wraps without truncation.',
    },
    status: {
      control: 'select',
      options: ['none', 'in-use'],
      mapping: {
        none: undefined,
        'in-use': (
          <Badge
            variant={BadgeVariant.Accent}
            size={BadgeSize.Small}
            style={BadgeStyle.Light}
          >
            <FormattedMessage {...storyMessages.status} />
          </Badge>
        ),
      },
      description:
        'Optional React node above the title, such as a status badge.',
    },
    children: {
      control: false,
      description: 'Content slot accepting any React node.',
    },
    isOpen: { control: false },
    onOpenChange: { control: false },
  },
  render: (args: PopoverPanelProps): ReactElement => <PanelStory {...args} />,
  parameters: {
    layout: 'fullscreen',
    design: {
      type: 'figma',
      url: 'https://www.figma.com/design/M0VshfkZ8PGmABCIQKAiKD/UI-Spec-Overall-App-Lab?node-id=4986-9346',
    },
    docs: {
      description: {
        component:
          'Pass a title, an optional status React node and children as the content. The header stays visible while the body scrolls. The panel starts at 340 px wide and supports sizes from 280 × 180 px to 600 × 600 px, within the viewport. Drag the header to move the panel and the bottom corner to resize it. Arrow keys move or resize by 8 px, or 32 px with Shift. An anchored panel follows its trigger during scroll. A moved or resized panel stays in place. Keyboard focus can move between open panels. Each trigger toggles its own panel, and each close button closes its own panel. Escape closes the panel that has focus. Clicking outside all panels and their triggers closes them all.',
      },
    },
  },
  decorators: [
    (Story): ReactElement => (
      <IntlProvider locale="en">
        <div style={{ padding: '80px' }}>
          <Story />
        </div>
      </IntlProvider>
    ),
  ],
} as Meta<typeof PopoverPanel>;

type Story = StoryObj<typeof PopoverPanel>;

export const Default: Story = {};

export const WithStatus: Story = {
  args: { status: 'in-use' },
};

export const LongDescription: Story = {
  args: { children: <DescriptionContent /> },
};

export const DescriptionAndChips: Story = {
  args: {
    status: 'in-use',
    children: (
      <>
        <DescriptionContent />
        <ChipsContent />
      </>
    ),
  },
};

export const MultiplePanels: Story = {
  render: (args: PopoverPanelProps): ReactElement => (
    <MultiplePanelsStory {...args} />
  ),
};

export const CustomContent: Story = {
  args: {
    status: 'in-use',
    children: (
      <>
        <DescriptionContent />
        <div style={{ padding: '4px 12px' }}>
          <Checkbox defaultSelected>
            <FormattedMessage {...storyMessages.option} />
          </Checkbox>
        </div>
      </>
    ),
  },
};
