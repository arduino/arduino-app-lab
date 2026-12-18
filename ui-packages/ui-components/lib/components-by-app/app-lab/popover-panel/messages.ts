import { defineMessages } from 'react-intl';

export const messages = defineMessages({
  close: {
    id: 'popoverPanel.close',
    defaultMessage: 'Close {title}',
    description: 'Close the information panel',
  },
  move: {
    id: 'popoverPanel.move',
    defaultMessage: 'Move {title}',
    description: 'Drag the panel header or use arrow keys to move the panel',
  },
  resize: {
    id: 'popoverPanel.resize',
    defaultMessage: 'Resize {title}',
    description:
      'Drag the resize control or use arrow keys to resize the panel',
  },
  showMore: {
    id: 'popoverPanel.showMore',
    defaultMessage: 'Show more',
    description: 'Expand the panel description',
  },
  showLess: {
    id: 'popoverPanel.showLess',
    defaultMessage: 'Show less',
    description: 'Collapse the panel description or chip list',
  },
  showMoreChips: {
    id: 'popoverPanel.showMoreChips',
    defaultMessage: '+{count} more',
    description: 'Show the chips hidden from the panel chip list',
  },
});
