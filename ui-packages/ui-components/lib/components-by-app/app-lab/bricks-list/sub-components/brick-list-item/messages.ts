import { defineMessages } from 'react-intl';

export const messages = defineMessages({
  author: {
    id: 'brickListItem.author',
    defaultMessage: 'by {author}',
    description: 'Author line under the brick description in the brick list',
  },
  authorYou: {
    id: 'brickListItem.authorYou',
    defaultMessage: 'by you',
    description:
      'Author line under the description of a custom Brick of the App in the brick list',
  },
});
