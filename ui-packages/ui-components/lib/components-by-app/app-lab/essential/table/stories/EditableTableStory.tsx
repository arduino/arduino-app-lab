import { ReactElement, useCallback, useEffect, useMemo, useState } from 'react';
import { MessageDescriptor } from 'react-intl';

import { Input, InputStyle } from '../../../../../essential/input';
import { useI18n } from '../../../../../i18n/useI18n';
import { Button, ButtonSize } from '../../button';
import { Select } from '../../select';
import {
  Table,
  TableBody,
  TableCell,
  TableColumn,
  TableContainer,
  TableHeader,
  TableRow,
} from '..';
import { messages } from './messages';
import styles from './table-stories.module.scss';

const columnDefinitions: {
  id: string;
  message: MessageDescriptor;
  width?: number;
}[] = [
  { id: 'name', message: messages.name, width: 240 },
  { id: 'board', message: messages.board, width: 160 },
  { id: 'notes', message: messages.notes, width: 160 },
  { id: 'actions', message: messages.actions },
];

const boards = [
  { id: 'uno', label: 'Arduino Uno' },
  { id: 'nano', label: 'Arduino Nano' },
];

interface Item {
  id: number;
  name: string;
  board: string;
}

const initialItems: Item[] = [
  { id: 1, name: 'Device 0001', board: 'uno' },
  { id: 2, name: 'Device 0002', board: 'nano' },
  { id: 3, name: 'Device 0003', board: 'uno' },
];

function NameInput({
  item,
  label,
  onCommit,
}: {
  item: Item;
  label: string;
  onCommit: (id: number, name: string) => void;
}): ReactElement {
  const [draft, setDraft] = useState(item.name);

  useEffect(() => {
    setDraft(item.name);
  }, [item.name]);

  return (
    <Input
      aria-label={label}
      inputStyle={InputStyle.AppLab}
      inputSize="small"
      value={draft}
      onChange={setDraft}
      onBlur={(): void => {
        if (draft !== item.name) onCommit(item.id, draft);
      }}
    />
  );
}

export function EditableTableStory(): ReactElement {
  const { formatMessage } = useI18n();
  const [items, setItems] = useState(initialItems);
  const [savedId, setSavedId] = useState<number>();
  const columns = useMemo(
    () =>
      columnDefinitions.map((column) => ({
        ...column,
        label: formatMessage(column.message),
      })),
    [formatMessage],
  );

  const updateName = useCallback((id: number, name: string): void => {
    setItems((current) =>
      current.map((item) => (item.id === id ? { ...item, name } : item)),
    );
  }, []);
  const updateBoard = useCallback((id: number, board: string): void => {
    setItems((current) =>
      current.map((item) => (item.id === id ? { ...item, board } : item)),
    );
  }, []);
  const save = useCallback((id: number): void => setSavedId(id), []);
  const table = useMemo(
    (): ReactElement => (
      <TableContainer>
        <Table
          aria-label={formatMessage(messages.settings)}
          keyboardNavigationBehavior="tab"
        >
          <TableHeader columns={columns}>
            {(column): ReactElement => (
              <TableColumn
                isRowHeader={column.id === 'name'}
                isPinned={column.id === 'name'}
                isActions={column.id === 'actions'}
                hideLabel={column.id === 'actions'}
                width={column.id === 'name' ? '1fr' : column.width}
                minWidth={column.width}
              >
                {column.label}
              </TableColumn>
            )}
          </TableHeader>
          <TableBody
            items={items}
            dependencies={[
              columns,
              updateName,
              updateBoard,
              save,
              formatMessage,
            ]}
          >
            {(item): ReactElement => (
              <TableRow
                id={item.id}
                columns={columns}
                dependencies={[
                  item,
                  updateName,
                  updateBoard,
                  save,
                  formatMessage,
                ]}
              >
                {(column): ReactElement => (
                  <TableCell
                    textValue={column.id === 'name' ? item.name : column.label}
                  >
                    {column.id === 'name' && (
                      <NameInput
                        item={item}
                        label={`${column.label} ${item.id}`}
                        onCommit={updateName}
                      />
                    )}
                    {column.id === 'board' && (
                      <Select
                        label={`${column.label} ${item.id}`}
                        surface="below-1"
                        value={item.board}
                        items={boards}
                        onChange={(board): void => {
                          if (board === null) return;
                          updateBoard(item.id, String(board));
                        }}
                      />
                    )}
                    {column.id === 'actions' && (
                      <Button
                        size={ButtonSize.XSmall}
                        onClick={(): void => save(item.id)}
                      >
                        {formatMessage(messages.save)}
                      </Button>
                    )}
                  </TableCell>
                )}
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
    ),
    [columns, formatMessage, items, save, updateBoard, updateName],
  );
  const savedItem = items.find((item) => item.id === savedId);

  return (
    <>
      {table}
      <output className={styles['status']} aria-live="polite">
        {savedItem && formatMessage(messages.saved, { name: savedItem.name })}
      </output>
    </>
  );
}
