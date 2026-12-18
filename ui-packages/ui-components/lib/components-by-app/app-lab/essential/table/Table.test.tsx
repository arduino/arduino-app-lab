import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  ComponentProps,
  createRef,
  ReactElement,
  ReactNode,
  useState,
} from 'react';
import {
  ResizableTableContainerProps,
  Table as AriaTable,
  TableProps as AriaTableProps,
} from 'react-aria-components';
import { IntlProvider } from 'react-intl';
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  expectTypeOf,
  it,
  vi,
} from 'vitest';

import {
  Table,
  TableBody,
  TableCell,
  TableColumn,
  TableColumnProps,
  TableContainer,
  TableContainerProps,
  TableHeader,
  TableProps,
  TableRow,
} from './';
import { EditableTableStory } from './stories/EditableTableStory';

beforeAll(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe = (): void => undefined;
      unobserve = (): void => undefined;
      disconnect = (): void => undefined;
    },
  );
});

afterAll(() => vi.unstubAllGlobals());

function EditableCell(): ReactElement {
  const [value, setValue] = useState('Model');
  return (
    <input
      aria-label="Model name"
      value={value}
      onChange={(event): void => setValue(event.target.value)}
    />
  );
}

interface Item {
  id: string;
  name: string;
}

const columns = [
  { id: 'name', label: 'Name', isRowHeader: true },
  { id: 'actions', label: 'Actions', isRowHeader: false },
];

function DataTable({
  items,
  visibleColumns = columns,
  onDownload,
  onRenderRow,
}: {
  items: Item[];
  visibleColumns?: typeof columns;
  onDownload: (id: string) => void;
  onRenderRow?: (id: string) => void;
}): ReactElement {
  return (
    <Table aria-label="Models">
      <TableHeader columns={visibleColumns}>
        {(column): ReactElement => (
          <TableColumn isRowHeader={column.isRowHeader}>
            {column.label}
          </TableColumn>
        )}
      </TableHeader>
      <TableBody
        items={items}
        dependencies={[visibleColumns, onDownload, onRenderRow]}
      >
        {(item): ReactElement => {
          onRenderRow?.(item.id);
          return (
            <TableRow
              id={item.id}
              columns={visibleColumns}
              dependencies={[item, onDownload]}
            >
              {(column): ReactElement => (
                <TableCell
                  textValue={column.id === 'name' ? item.name : 'Download'}
                >
                  {column.id === 'name' ? (
                    item.name
                  ) : (
                    <button onClick={(): void => onDownload(item.id)}>
                      Download {item.name}
                    </button>
                  )}
                </TableCell>
              )}
            </TableRow>
          );
        }}
      </TableBody>
    </Table>
  );
}

function SizingTable({
  withActions,
  progress = 'Ready',
  rowCount = 1,
  pinnedDefaults = false,
  fitActions = false,
  wrapActions = false,
  typeDefaults = false,
}: {
  withActions: boolean;
  progress?: string;
  rowCount?: number;
  pinnedDefaults?: boolean;
  fitActions?: boolean;
  wrapActions?: boolean;
  typeDefaults?: boolean;
}): ReactElement {
  const nameSize: Pick<TableColumnProps, 'width' | 'minWidth'> = pinnedDefaults
    ? {}
    : { width: '1fr', minWidth: 240 };
  const typeSize: Pick<TableColumnProps, 'width' | 'minWidth'> = typeDefaults
    ? {}
    : { width: 96, minWidth: 96 };
  return (
    <TableContainer
      data-testid="table-viewport"
      style={{ border: '1px solid currentColor' }}
    >
      <Table aria-label="Models">
        <TableHeader>
          <TableColumn id="name" isRowHeader isPinned {...nameSize}>
            Name
          </TableColumn>
          <TableColumn id="type" isPinned {...typeSize}>
            Type
          </TableColumn>
          <TableColumn id="source" width={160}>
            Source
          </TableColumn>
          <TableColumn id="runtime" width={240}>
            Runtime
          </TableColumn>
          <TableColumn
            id="last"
            isActions={withActions}
            width={fitActions ? undefined : 180}
          >
            {withActions ? 'Actions' : 'Status'}
          </TableColumn>
        </TableHeader>
        <TableBody>
          {Array.from({ length: rowCount }, (_, index) => (
            <TableRow id={String(index)} key={index}>
              <TableCell>{index === 0 ? 'First' : 'Second'}</TableCell>
              <TableCell>Curated</TableCell>
              <TableCell>Arduino</TableCell>
              <TableCell>Runtime</TableCell>
              <TableCell>
                {wrapActions ? (
                  <div style={{ display: 'flex' }}>
                    <span>{progress}</span>
                  </div>
                ) : (
                  progress
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

describe('Table', () => {
  it('exposes exactly the native Table props and ref contract', () => {
    expectTypeOf<TableProps>().toEqualTypeOf<AriaTableProps>();
    expectTypeOf<TableContainerProps>().toEqualTypeOf<ResizableTableContainerProps>();
    expectTypeOf<ComponentProps<typeof Table>>().toEqualTypeOf<
      ComponentProps<typeof AriaTable>
    >();
  });

  const missingValues: { label: string; value: ReactNode }[] = [
    { label: 'undefined', value: undefined },
    { label: 'null', value: null },
    { label: 'false', value: false },
    { label: 'empty string', value: '' },
    { label: 'whitespace', value: '   ' },
    { label: 'empty array', value: [] },
    { label: 'empty fragment', value: <>{null}</> },
  ];

  it.each(missingValues)('renders a dash for $label values', ({ value }) => {
    render(
      <Table aria-label="Models">
        <TableHeader>
          <TableColumn isRowHeader>Name</TableColumn>
          <TableColumn>Publisher</TableColumn>
        </TableHeader>
        <TableBody>
          <TableRow id="model">
            <TableCell>Model</TableCell>
            <TableCell>{value}</TableCell>
          </TableRow>
        </TableBody>
      </Table>,
    );
    expect(screen.getByRole('gridcell')).toHaveTextContent('—');
  });

  it('keeps zero and applies the missing-value rule to render functions', () => {
    render(
      <Table aria-label="Models">
        <TableHeader>
          <TableColumn isRowHeader>Name</TableColumn>
          <TableColumn>Count</TableColumn>
          <TableColumn>Publisher</TableColumn>
        </TableHeader>
        <TableBody>
          <TableRow id="model">
            <TableCell>Model</TableCell>
            <TableCell>{0}</TableCell>
            <TableCell textValue="Publisher">{(): null => null}</TableCell>
          </TableRow>
        </TableBody>
      </Table>,
    );
    expect(screen.getAllByRole('gridcell')[0]).toHaveTextContent('0');
    expect(screen.getAllByRole('gridcell')[1]).toHaveTextContent('—');
  });

  it('renders emptyValue instead of the dash for an empty cell', () => {
    render(
      <Table aria-label="Models">
        <TableHeader>
          <TableColumn isRowHeader>Name</TableColumn>
          <TableColumn>Status</TableColumn>
          <TableColumn isActions>Actions</TableColumn>
        </TableHeader>
        <TableBody>
          <TableRow id="model">
            <TableCell>Model</TableCell>
            <TableCell emptyValue="n/a" />
            <TableCell textValue="Actions" emptyValue={null}>
              {(): null => null}
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>,
    );
    const [status, actions] = screen.getAllByRole('gridcell');
    expect(status).toHaveTextContent(/^n\/a$/);
    expect(actions).toBeEmptyDOMElement();
  });

  it('wraps plain text in a truncating span and leaves elements as they are', () => {
    render(
      <Table aria-label="Models">
        <TableHeader>
          <TableColumn isRowHeader>Name</TableColumn>
          <TableColumn>Size</TableColumn>
          <TableColumn>Actions</TableColumn>
        </TableHeader>
        <TableBody>
          <TableRow id="model">
            <TableCell>General purpose object detection</TableCell>
            <TableCell>{3} GB</TableCell>
            <TableCell textValue="Download">
              <button>Download</button>
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>,
    );
    const name = screen.getByRole('rowheader');
    const [size, actions] = screen.getAllByRole('gridcell');
    for (const cell of [name, size]) {
      expect(cell.children).toHaveLength(1);
      expect(cell.firstElementChild?.tagName).toBe('SPAN');
      expect(cell.firstElementChild?.className).toMatch(/cell-text/);
    }
    expect(size).toHaveTextContent(/^3 GB$/);
    expect(actions.firstElementChild?.tagName).toBe('BUTTON');
  });

  it('forwards native sorting and row action callbacks', async () => {
    const user = userEvent.setup();
    const onSortChange = vi.fn();
    const onRowAction = vi.fn();
    render(
      <Table
        aria-label="Models"
        onSortChange={onSortChange}
        onRowAction={onRowAction}
      >
        <TableHeader>
          <TableColumn id="name" isRowHeader allowsSorting>
            Name
          </TableColumn>
        </TableHeader>
        <TableBody>
          <TableRow id="model">
            <TableCell>Model</TableCell>
          </TableRow>
        </TableBody>
      </Table>,
    );
    await user.click(screen.getByRole('columnheader', { name: 'Name' }));
    expect(onSortChange).toHaveBeenCalledWith({
      column: 'name',
      direction: 'ascending',
    });
    await user.click(screen.getByRole('rowheader', { name: 'Model' }));
    expect(onRowAction).toHaveBeenCalledWith('model');
  });

  it('keeps the App Lab input focused while editing a dynamic row', async () => {
    const user = userEvent.setup();
    render(
      <IntlProvider locale="en">
        <EditableTableStory />
      </IntlProvider>,
    );
    const input = screen.getByRole('textbox', { name: 'Name 1' });

    await user.clear(input);
    await user.type(input, 'Updated model');
    expect(input).toHaveValue('Updated model');
    expect(input).toHaveFocus();
    await user.keyboard('{ArrowLeft}');
    expect(input).toHaveFocus();
    await user.click(screen.getAllByRole('button', { name: 'Save' })[0]);
    expect(screen.getByText('Saved Updated model')).toBeInTheDocument();
  });

  it('updates the board through the App Lab Select in an editable cell', async () => {
    const user = userEvent.setup();
    render(
      <IntlProvider locale="en">
        <EditableTableStory />
      </IntlProvider>,
    );
    const select = screen.getByRole('button', { name: /Board 1/ });

    expect(select).toHaveTextContent('Arduino Uno');
    await user.click(select);
    await user.click(screen.getByRole('option', { name: 'Arduino Nano' }));

    expect(select).toHaveTextContent('Arduino Nano');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('reuses unchanged items when a row is edited or the parent rerenders', () => {
    const items = [
      { id: 'first', name: 'First' },
      { id: 'second', name: 'Second' },
    ];
    const onDownload = vi.fn();
    const onRenderRow = vi.fn();
    const { rerender } = render(
      <DataTable
        items={items}
        onDownload={onDownload}
        onRenderRow={onRenderRow}
      />,
    );
    onRenderRow.mockClear();

    rerender(
      <DataTable
        items={items}
        onDownload={onDownload}
        onRenderRow={onRenderRow}
      />,
    );
    expect(onRenderRow).not.toHaveBeenCalled();

    rerender(
      <DataTable
        items={[{ ...items[0], name: 'Edited' }, items[1]]}
        onDownload={onDownload}
        onRenderRow={onRenderRow}
      />,
    );
    expect(
      screen.getByRole('rowheader', { name: 'Edited' }),
    ).toBeInTheDocument();
    expect(onRenderRow).toHaveBeenCalledWith('first');
    expect(onRenderRow).not.toHaveBeenCalledWith('second');
  });

  it('refreshes cached actions when the callback changes', () => {
    const items = [{ id: 'first', name: 'First' }];
    const previous = vi.fn();
    const current = vi.fn();
    const { rerender } = render(
      <DataTable items={items} onDownload={previous} />,
    );

    rerender(<DataTable items={items} onDownload={current} />);
    fireEvent.click(screen.getByRole('button', { name: 'Download First' }));
    expect(current).toHaveBeenCalledWith('first');
    expect(previous).not.toHaveBeenCalled();
  });

  it('updates dynamic columns and retains row identity on reorder', () => {
    const items = [
      { id: 'first', name: 'First' },
      { id: 'second', name: 'Second' },
    ];
    const onDownload = vi.fn();
    const { rerender } = render(
      <DataTable items={items} onDownload={onDownload} />,
    );
    const second = screen.getByRole('rowheader', { name: 'Second' });

    rerender(
      <DataTable
        items={[items[1], items[0]]}
        visibleColumns={columns.slice(0, 1)}
        onDownload={onDownload}
      />,
    );
    expect(screen.getAllByRole('columnheader')).toHaveLength(1);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.getAllByRole('rowheader')).toEqual([
      second,
      screen.getByRole('rowheader', { name: 'First' }),
    ]);
  });

  it('composes interactive content and marks missing values with a dash', async () => {
    const onDownload = vi.fn();
    const user = userEvent.setup();
    render(
      <Table aria-label="Models" keyboardNavigationBehavior="tab">
        <TableHeader>
          <TableColumn isRowHeader>Name</TableColumn>
          <TableColumn>Publisher</TableColumn>
          <TableColumn>Actions</TableColumn>
        </TableHeader>
        <TableBody>
          <TableRow id="model">
            <TableCell textValue="Model">
              <EditableCell />
            </TableCell>
            <TableCell />
            <TableCell textValue="Download">
              <button onClick={onDownload}>Download</button>
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>,
    );

    const row = screen
      .getByRole('textbox', { name: 'Model name' })
      .closest('tr')!;
    expect(within(row).getAllByRole('gridcell')).toHaveLength(2);
    expect(within(row).getAllByRole('gridcell')[0]).toHaveTextContent('—');
    await user.type(
      screen.getByRole('textbox', { name: 'Model name' }),
      ' edited',
    );
    expect(screen.getByRole('textbox')).toHaveValue('Model edited');
    await user.click(screen.getByRole('button', { name: 'Download' }));
    expect(onDownload).toHaveBeenCalledTimes(1);
  });

  it('keeps a visually hidden column label accessible', () => {
    render(
      <Table aria-label="Models">
        <TableHeader>
          <TableColumn isRowHeader>Name</TableColumn>
          <TableColumn hideLabel>Actions</TableColumn>
        </TableHeader>
        <TableBody>
          <TableRow id="model">
            <TableCell>Model</TableCell>
            <TableCell />
          </TableRow>
        </TableBody>
      </Table>,
    );

    expect(
      screen.getByRole('columnheader', { name: 'Actions' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('columnheader', { name: 'Name' }),
    ).toBeInTheDocument();
  });

  it('preserves refs, render functions, and caller classes', () => {
    const containerRef = createRef<HTMLDivElement>();
    const tableRef = createRef<HTMLTableElement>();
    const columnRef = createRef<HTMLTableCellElement>();
    const rowRef = createRef<HTMLTableRowElement>();
    const cellRef = createRef<HTMLTableCellElement>();
    render(
      <TableContainer ref={containerRef} className="custom-container">
        <Table
          ref={tableRef}
          aria-label="Models"
          className={(): string => 'custom-table'}
        >
          <TableHeader>
            <TableColumn
              ref={columnRef}
              isRowHeader
              isPinned
              textValue="Name"
              className={(): string => 'custom-column'}
            >
              {(): string => 'Name'}
            </TableColumn>
          </TableHeader>
          <TableBody>
            <TableRow ref={rowRef} id="model">
              <TableCell ref={cellRef} textValue="Model">
                {(): string => 'Model'}
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </TableContainer>,
    );

    expect(containerRef.current).toBe(screen.getByRole('grid').parentElement);
    expect(containerRef.current).toHaveClass('custom-container');
    expect(tableRef.current).toBe(screen.getByRole('grid'));
    expect(tableRef.current).toHaveClass('custom-table');
    expect(columnRef.current).toBe(screen.getByRole('columnheader'));
    expect(columnRef.current).toHaveClass('custom-column');
    expect(rowRef.current).toBe(screen.getByRole('row', { name: 'Model' }));
    expect(cellRef.current).toBe(
      screen.getByRole('rowheader', { name: 'Model' }),
    );
  });

  it('renders an empty state and keeps the empty grid keyboard focusable', async () => {
    const user = userEvent.setup();
    render(
      <Table aria-label="Models">
        <TableHeader>
          <TableColumn isRowHeader>Name</TableColumn>
        </TableHeader>
        <TableBody items={[]} renderEmptyState={(): string => 'No models'}>
          {(): ReactElement => (
            <TableRow>
              <TableCell />
            </TableRow>
          )}
        </TableBody>
      </Table>,
    );

    expect(screen.getByRole('grid', { name: 'Models' })).toBeInTheDocument();
    expect(screen.getByText('No models')).toBeInTheDocument();
    await user.tab();
    expect(screen.getByRole('grid')).toHaveFocus();
    expect(screen.getByRole('grid')).toHaveAttribute('data-focus-visible');
  });

  it('preserves controlled selection and row state render props', async () => {
    const onSelectionChange = vi.fn();
    render(
      <Table
        aria-label="Models"
        selectionMode="single"
        selectedKeys={['first']}
        onSelectionChange={onSelectionChange}
      >
        <TableHeader>
          <TableColumn isRowHeader>Name</TableColumn>
        </TableHeader>
        <TableBody>
          <TableRow id="first">
            <TableCell textValue="First">
              {({ isSelected }): string => (isSelected ? 'Selected' : 'First')}
            </TableCell>
          </TableRow>
          <TableRow id="second">
            <TableCell>Second</TableCell>
          </TableRow>
        </TableBody>
      </Table>,
    );

    expect(screen.getByRole('row', { name: 'Selected' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    fireEvent.click(screen.getByRole('rowheader', { name: 'Second' }));
    expect(onSelectionChange).toHaveBeenCalledTimes(1);
    expect([...onSelectionChange.mock.calls[0][0]]).toEqual(['second']);
  });

  describe('column layout', () => {
    beforeEach(() => {
      const positions = new WeakMap<HTMLElement, number>();
      vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(
        640,
      );
      vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(
        1000,
      );
      vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(
        function (this: HTMLElement): number {
          const { borderLeftWidth, borderRightWidth } = getComputedStyle(this);
          return (
            (parseFloat(this.style.width) || 640) +
            (parseFloat(borderLeftWidth) || 0) +
            (parseFloat(borderRightWidth) || 0)
          );
        },
      );
      vi.spyOn(
        HTMLElement.prototype,
        'getBoundingClientRect',
      ).mockImplementation(function (this: HTMLElement): DOMRect {
        const width = parseFloat(this.style.width) || 640;
        return {
          x: 0,
          y: 0,
          width,
          height: 32,
          top: 0,
          right: width,
          bottom: 32,
          left: 0,
          toJSON: (): Record<string, number> => ({ width, height: 32 }),
        };
      });
      Object.defineProperty(HTMLElement.prototype, 'scrollLeft', {
        configurable: true,
        get(this: HTMLElement): number {
          return positions.get(this) ?? 0;
        },
        set(this: HTMLElement, value: number) {
          positions.set(
            this,
            Math.max(0, Math.min(value, this.scrollWidth - this.clientWidth)),
          );
        },
      });
    });

    afterEach(() => {
      vi.restoreAllMocks();
      Reflect.deleteProperty(HTMLElement.prototype, 'scrollLeft');
    });

    it.each([
      { withActions: true, minWidth: '518px', initialScroll: 360 },
      { withActions: false, minWidth: '498px', initialScroll: 0 },
    ])(
      'sizes pinned columns and the first scrollable viewport with actions=$withActions',
      async ({ withActions, minWidth, initialScroll }) => {
        render(<SizingTable withActions={withActions} />);
        const viewport = screen.getByTestId('table-viewport');
        await waitFor(() =>
          expect(viewport.style.getPropertyValue('--table-min-width')).toBe(
            minWidth,
          ),
        );
        const name = screen.getByRole('columnheader', { name: 'Name' });
        const type = screen.getByRole('columnheader', { name: 'Type' });
        const first = screen.getByRole('rowheader', { name: 'First' });
        const curated = screen.getByRole('gridcell', { name: 'Curated' });
        for (const cell of [name, first]) {
          expect(cell).toHaveAttribute('data-table-pinned');
          expect(cell.style.getPropertyValue('--table-pinned-offset')).toBe(
            '0px',
          );
        }
        for (const cell of [type, curated]) {
          expect(cell).toHaveAttribute('data-table-pinned');
          expect(cell.style.getPropertyValue('--table-pinned-offset')).toBe(
            '240px',
          );
        }
        for (const cell of [name, first]) {
          expect(cell).not.toHaveAttribute('data-table-pinned-last');
        }
        for (const cell of [type, curated]) {
          expect(cell).toHaveAttribute('data-table-pinned-last');
        }
        const last = screen.getByRole('gridcell', { name: 'Ready' });
        if (withActions) {
          expect(last).toHaveAttribute('data-table-actions');
        } else {
          expect(last).not.toHaveAttribute('data-table-actions');
        }
        expect(curated).not.toHaveAttribute('data-table-actions');
        expect(type).toHaveStyle({ width: '96px' });
        expect(
          screen.getByRole('columnheader', { name: 'Source' }),
        ).toHaveStyle({ width: '160px' });
        expect(
          screen.getByRole('gridcell', { name: 'Ready' }),
        ).not.toHaveAttribute('data-table-pinned');
        await waitFor(() => expect(viewport.scrollLeft).toBe(initialScroll));
      },
    );

    it('gives a pinned column without a width the fill width and a 240px minimum', async () => {
      render(<SizingTable withActions pinnedDefaults />);
      const viewport = screen.getByTestId('table-viewport');
      await waitFor(() =>
        expect(viewport.style.getPropertyValue('--table-min-width')).toBe(
          '518px',
        ),
      );
      expect(
        screen.getByRole('columnheader', { name: 'Name' }),
      ).toHaveAttribute('data-table-column-min-width', '240');
      expect(
        screen
          .getByRole('columnheader', { name: 'Type' })
          .style.getPropertyValue('--table-pinned-offset'),
      ).toBe('240px');
    });

    it('fills only the first of two pinned columns without a width', async () => {
      render(<SizingTable withActions pinnedDefaults typeDefaults />);
      const name = screen.getByRole('columnheader', { name: 'Name' });
      const type = screen.getByRole('columnheader', { name: 'Type' });
      await waitFor(() =>
        expect(type).toHaveAttribute('data-table-column-fixed'),
      );
      expect(type).toHaveStyle({ width: '240px' });
      expect(type).toHaveAttribute('data-table-column-min-width', '240');
      expect(name).not.toHaveAttribute('data-table-column-fixed');
      expect(name).toHaveAttribute('data-table-column-min-width', '240');
    });

    it('sizes an actions column without a width to its widest cell', async () => {
      vi.spyOn(
        HTMLElement.prototype,
        'getBoundingClientRect',
      ).mockImplementation(function (this: HTMLElement): DOMRect {
        const width =
          this.tagName === 'SPAN'
            ? this.textContent === 'Downloading (25%)'
              ? 150
              : 90
            : parseFloat(this.style.width) || 640;
        return { width, left: 0, right: width } as DOMRect;
      });
      const { rerender } = render(<SizingTable withActions fitActions />);
      const header = screen.getByRole('columnheader', { name: 'Actions' });
      await waitFor(() => expect(header).toHaveStyle({ width: '90px' }));

      rerender(
        <SizingTable withActions fitActions progress="Downloading (25%)" />,
      );
      await waitFor(() => expect(header).toHaveStyle({ width: '150px' }));
      const viewport = screen.getByTestId('table-viewport');
      await waitFor(() =>
        expect(viewport.style.getPropertyValue('--table-min-width')).toBe(
          '488px',
        ),
      );
    });

    it('sizes an actions column to content wrapped in a flex container', async () => {
      // jsdom drops `width: max-content`, so record the assignment instead.
      const atMaxContent = new Set<CSSStyleDeclaration>();
      const widthSetter = Object.getOwnPropertyDescriptor(
        CSSStyleDeclaration.prototype,
        'width',
      )?.set;
      vi.spyOn(
        CSSStyleDeclaration.prototype,
        'width',
        'set',
      ).mockImplementation(function (
        this: CSSStyleDeclaration,
        value: string,
      ): void {
        if (value === 'max-content') {
          atMaxContent.add(this);
        } else {
          atMaxContent.delete(this);
        }
        widthSetter?.call(this, value);
      });
      vi.spyOn(
        HTMLElement.prototype,
        'getBoundingClientRect',
      ).mockImplementation(function (this: HTMLElement): DOMRect {
        const width = atMaxContent.has(this.style)
          ? 90
          : parseFloat(this.style.width) || 640;
        return { width, left: 0, right: width } as DOMRect;
      });
      render(<SizingTable withActions fitActions wrapActions />);
      const header = screen.getByRole('columnheader', { name: 'Actions' });
      await waitFor(() => expect(header).toHaveStyle({ width: '90px' }));
      const wrapper = screen.getByText('Ready').parentElement;
      expect(wrapper?.style.width).toBe('');
    });

    it('marks the container as scrolled only while it is not at the start', async () => {
      render(<SizingTable withActions />);
      const viewport = screen.getByTestId('table-viewport');
      await waitFor(() =>
        expect(viewport).toHaveAttribute('data-table-scrolled'),
      );

      viewport.scrollLeft = 0;
      fireEvent.scroll(viewport);
      expect(viewport).not.toHaveAttribute('data-table-scrolled');

      viewport.scrollLeft = 40;
      fireEvent.scroll(viewport);
      expect(viewport).toHaveAttribute('data-table-scrolled');
    });

    it('does not mark a table that opens at the start as scrolled', async () => {
      render(<SizingTable withActions={false} />);
      const viewport = screen.getByTestId('table-viewport');
      await waitFor(() =>
        expect(viewport.style.getPropertyValue('--table-min-width')).toBe(
          '498px',
        ),
      );
      expect(viewport).not.toHaveAttribute('data-table-scrolled');
    });

    it('preserves horizontal scroll when progress changes and rows are added', async () => {
      const { rerender } = render(<SizingTable withActions />);
      const viewport = screen.getByTestId('table-viewport');
      await waitFor(() => expect(viewport.scrollLeft).toBe(360));
      fireEvent.wheel(viewport, { deltaX: 73 });
      viewport.scrollLeft = 73;
      fireEvent.scroll(viewport);

      rerender(
        <SizingTable withActions progress="Downloading (25%)" rowCount={2} />,
      );
      expect(
        screen.getAllByRole('gridcell', { name: 'Downloading (25%)' }),
      ).toHaveLength(2);

      const addedRow = screen.getByRole('rowheader', { name: 'Second' });

      await waitFor(() =>
        expect(addedRow).toHaveAttribute('data-table-pinned'),
      );

      expect(viewport.scrollLeft).toBe(73);
    });
  });
});
