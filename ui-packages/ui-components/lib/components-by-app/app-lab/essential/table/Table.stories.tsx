import { Download } from '@cloud-editor-mono/images/assets/icons';
import { Canvas, Description, Title } from '@storybook/addon-docs/blocks';
import { Meta } from '@storybook/react-vite';
import { ReactElement, useState } from 'react';
import { IntlProvider } from 'react-intl';

import { useI18n } from '../../../../i18n/useI18n';
import { Button, ButtonSize, ButtonVariant } from '../button';
import {
  Table,
  TableBody,
  TableCell,
  TableColumn,
  TableContainer,
  TableHeader,
  TableRow,
} from './';
import { EditableTableStory } from './stories/EditableTableStory';
import { messages } from './stories/messages';
import styles from './stories/table-stories.module.scss';
import { TableLayoutStory } from './stories/TableLayoutStory';

export default {
  title: 'App Lab Essential/Table',
  component: Table,
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'App Lab table built on [React Aria Components Table](https://react-aria.adobe.com/Table). `Table` preserves the native props, callbacks, render props, and refs. `TableContainer` uses React Aria’s `ResizableTableContainer` for native column widths. Give the first pinned column `isPinned`, `width="1fr"` and a `minWidth`; give other columns fixed widths. Additional pinned columns use `isPinned` and a fixed width. Mark the actions column with `isActions` and leave its width out: it takes the width of its widest cell, so it is never cut. Overflowing tables initially scroll to the end so actions are visible. Without actions they start at the beginning. Pinned columns stay visible, while actions scroll normally. The container minimum width reserves the pinned columns plus actions, or the first scrolling column when there are no actions. An empty `TableCell` shows `—`; pass `emptyValue={null}` to leave it empty, for example in an actions cell of a row without an action.',
      },
      page: (): ReactElement => (
        <>
          <Title />
          <Description />
          <Canvas of={Overview} sourceState="shown" />
        </>
      ),
    },
  },
  decorators: [
    (Story): ReactElement => (
      <IntlProvider locale="en">
        <div className={styles['canvas']}>
          <Story />
        </div>
      </IntlProvider>
    ),
  ],
} as Meta<typeof Table>;

export const Overview = (): ReactElement => {
  const { formatMessage } = useI18n();
  const [downloaded, setDownloaded] = useState<string[]>([]);

  return (
    <TableContainer style={{ maxWidth: 760 }}>
      <Table aria-label={formatMessage(messages.devices)}>
        <TableHeader>
          <TableColumn
            id="name"
            isRowHeader
            isPinned
            width="1fr"
            minWidth={240}
          >
            {formatMessage(messages.name)}
          </TableColumn>
          <TableColumn id="board" width={160}>
            {formatMessage(messages.board)}
          </TableColumn>
          <TableColumn id="source" width={160}>
            {formatMessage(messages.source)}
          </TableColumn>
          <TableColumn id="version" width={80}>
            {formatMessage(messages.version)}
          </TableColumn>
          <TableColumn id="owner" width={160}>
            {formatMessage(messages.owner)}
          </TableColumn>
          <TableColumn id="notes" width={240}>
            {formatMessage(messages.notes)}
          </TableColumn>
          <TableColumn id="actions" isActions hideLabel>
            {formatMessage(messages.actions)}
          </TableColumn>
        </TableHeader>
        <TableBody>
          <TableRow id="weather-station">
            <TableCell>Weather station</TableCell>
            <TableCell>Arduino UNO Q</TableCell>
            <TableCell>Workspace</TableCell>
            <TableCell>1.2.0</TableCell>
            <TableCell>Team A</TableCell>
            <TableCell>Outdoor sensors</TableCell>
            <TableCell textValue={formatMessage(messages.actions)}>
              <Button
                Icon={Download}
                aria-label={formatMessage(
                  downloaded.includes('weather-station')
                    ? messages.downloaded
                    : messages.download,
                )}
                size={ButtonSize.XSmall}
                variant={ButtonVariant.Secondary}
                disabled={downloaded.includes('weather-station')}
                onClick={(): void =>
                  setDownloaded((current) => [...current, 'weather-station'])
                }
              >
                {formatMessage(
                  downloaded.includes('weather-station')
                    ? messages.downloaded
                    : messages.download,
                )}
              </Button>
            </TableCell>
          </TableRow>
          <TableRow id="light-controller">
            <TableCell>Light controller</TableCell>
            <TableCell>Arduino Nano</TableCell>
            <TableCell>Library</TableCell>
            <TableCell>1.0.3</TableCell>
            <TableCell />
            <TableCell>LED control</TableCell>
            <TableCell textValue={formatMessage(messages.actions)}>
              <Button
                Icon={Download}
                aria-label={formatMessage(
                  downloaded.includes('light-controller')
                    ? messages.downloaded
                    : messages.download,
                )}
                size={ButtonSize.XSmall}
                variant={ButtonVariant.Secondary}
                disabled={downloaded.includes('light-controller')}
                onClick={(): void =>
                  setDownloaded((current) => [...current, 'light-controller'])
                }
              >
                {formatMessage(
                  downloaded.includes('light-controller')
                    ? messages.downloaded
                    : messages.download,
                )}
              </Button>
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </TableContainer>
  );
};

Overview.tags = ['!dev'];

export const MixedContent = (): ReactElement => <EditableTableStory />;

MixedContent.tags = ['!autodocs'];

export const Empty = (): ReactElement => {
  const { formatMessage } = useI18n();

  return (
    <TableContainer>
      <Table aria-label={formatMessage(messages.devices)}>
        <TableHeader>
          <TableColumn isRowHeader>{formatMessage(messages.name)}</TableColumn>
          <TableColumn>{formatMessage(messages.board)}</TableColumn>
        </TableHeader>
        <TableBody
          renderEmptyState={(): string => formatMessage(messages.empty)}
        >
          {[]}
        </TableBody>
      </Table>
    </TableContainer>
  );
};

Empty.tags = ['!autodocs'];

export const Fits = (): ReactElement => <TableLayoutStory width={1300} />;
Fits.tags = ['!autodocs'];

export const OverflowWithoutActions = (): ReactElement => (
  <TableLayoutStory width={700} hasActions={false} />
);
OverflowWithoutActions.tags = ['!autodocs'];

export const OverflowWithActions = (): ReactElement => (
  <TableLayoutStory width={700} />
);
OverflowWithActions.tags = ['!autodocs'];

export const TwoPinnedColumns = (): ReactElement => (
  <TableLayoutStory width={860} pinnedColumns={2} />
);
TwoPinnedColumns.tags = ['!autodocs'];

export const MinimumWidth = (): ReactElement => (
  <TableLayoutStory width={500} />
);
MinimumWidth.tags = ['!autodocs'];
