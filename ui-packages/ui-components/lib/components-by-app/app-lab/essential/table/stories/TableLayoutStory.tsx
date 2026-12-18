import { ReactElement } from 'react';

import { useI18n } from '../../../../../i18n/useI18n';
import { Button, ButtonSize, ButtonVariant } from '../../button';
import {
  Table,
  TableBody,
  TableCell,
  TableColumn,
  TableContainer,
  TableHeader,
  TableRow,
} from '../';
import { messages } from './messages';

interface TableLayoutStoryProps {
  width: number;
  hasActions?: boolean;
  pinnedColumns?: number;
}

export function TableLayoutStory({
  width,
  hasActions = true,
  pinnedColumns = 1,
}: TableLayoutStoryProps): ReactElement {
  const { formatMessage } = useI18n();

  return (
    <div style={{ width, maxWidth: '100%' }}>
      <TableContainer>
        <Table aria-label={formatMessage(messages.devices)}>
          <TableHeader>
            <TableColumn isRowHeader isPinned width="1fr" minWidth={240}>
              {formatMessage(messages.name)}
            </TableColumn>
            <TableColumn isPinned={pinnedColumns === 2} width={160}>
              {formatMessage(messages.board)}
            </TableColumn>
            <TableColumn width={160}>
              {formatMessage(messages.source)}
            </TableColumn>
            <TableColumn width={160}>
              {formatMessage(messages.owner)}
            </TableColumn>
            <TableColumn width={80}>
              {formatMessage(messages.version)}
            </TableColumn>
            {hasActions && (
              <TableColumn isActions hideLabel>
                {formatMessage(messages.actions)}
              </TableColumn>
            )}
          </TableHeader>
          <TableBody>
            {[1, 2, 3].map((id) => (
              <TableRow id={id} key={id}>
                <TableCell>Device {id}</TableCell>
                <TableCell>Arduino UNO Q</TableCell>
                <TableCell>Workspace</TableCell>
                <TableCell>Team A</TableCell>
                <TableCell>1.0.0</TableCell>
                {hasActions && (
                  <TableCell textValue={formatMessage(messages.actions)}>
                    <Button
                      size={ButtonSize.XSmall}
                      variant={ButtonVariant.Secondary}
                    >
                      {formatMessage(messages.download)}
                    </Button>
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </div>
  );
}
