import {
  Bin,
  ChevronDown,
  Duplicate,
  Pencil,
  Plus,
  Upload,
} from '@cloud-editor-mono/images/assets/icons';
import { Meta } from '@storybook/react-vite';
import { ReactElement, useState } from 'react';
import { Pressable, Selection } from 'react-aria-components';

import { Button, ButtonSize, ButtonVariant } from '../button';
import {
  ContextMenuArea,
  Menu,
  MenuButton,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
  MenuTriggerProps,
} from './';

export default {
  title: 'App Lab Essential/MenuTrigger',
  component: MenuTrigger,
  args: {
    placement: 'bottom start',
    offset: 4,
    crossOffset: 0,
    shouldFlip: true,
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
} as Meta<typeof MenuTrigger>;

type PositionArgs = Omit<MenuTriggerProps, 'children'>;

const AppActions = (args: PositionArgs): ReactElement => (
  <MenuTrigger {...args}>
    <MenuButton label="App options" />
    <Menu size="small">
      <MenuItem id="rename" icon={Pencil}>
        Rename
      </MenuItem>
      <MenuItem id="duplicate" icon={Duplicate}>
        Duplicate
      </MenuItem>
      <MenuSeparator />
      <MenuItem id="delete" icon={Bin} isDestructive>
        Delete
      </MenuItem>
    </Menu>
  </MenuTrigger>
);

export const ThreeDots = {
  render: (args: PositionArgs): ReactElement => (
    <div style={{ padding: '160px 280px' }}>
      <AppActions {...args} />
    </div>
  ),
};

export const IconAndLabel = {
  render: (): ReactElement => (
    <div style={{ padding: '24px' }}>
      <MenuTrigger>
        <Pressable>
          <Button size={ButtonSize.Small} Icon={Plus} iconPosition="left">
            Create new app
          </Button>
        </Pressable>
        <Menu>
          <MenuItem id="create" icon={Plus}>
            Create new App
          </MenuItem>
          <MenuItem id="import" icon={Upload}>
            Import or install App
          </MenuItem>
        </Menu>
      </MenuTrigger>
    </div>
  ),
};

const CaretContent = (): ReactElement => {
  const [selected, setSelected] = useState<Selection>(new Set(['usb']));
  const labels: Record<string, string> = {
    audio: 'Audio Codec Zero',
    usb: 'USB HAT',
    precision: 'High Precision HAT',
  };
  const [selectedKey] = selected === 'all' ? [] : [...selected];

  return (
    <div style={{ padding: '24px' }}>
      <MenuTrigger>
        <Pressable>
          <Button
            size={ButtonSize.XSmall}
            variant={ButtonVariant.Secondary}
            Icon={ChevronDown}
          >
            {labels[String(selectedKey)] ?? 'Select HAT'}
          </Button>
        </Pressable>
        <Menu
          aria-label="HAT type"
          size="small"
          selectionMode="single"
          disallowEmptySelection
          selectedKeys={selected}
          onSelectionChange={setSelected}
        >
          {Object.entries(labels).map(([id, label]) => (
            <MenuItem key={id} id={id}>
              {label}
            </MenuItem>
          ))}
        </Menu>
      </MenuTrigger>
    </div>
  );
};

export const Caret = {
  render: CaretContent,
};

const rowStyle = {
  padding: '6px 8px',
  borderRadius: '4px',
  cursor: 'default',
};

const ContextMenuContent = (): ReactElement => {
  const [lastAction, setLastAction] = useState('none');

  return (
    <div style={{ padding: '24px', width: '320px' }}>
      <MenuTrigger trigger="contextMenu">
        <ContextMenuArea
          aria-label="Files"
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '2px',
            minHeight: '200px',
            padding: '4px',
            border: '1px dashed var(--border-default)',
            borderRadius: '8px',
          }}
        >
          {['main.py', 'app.yaml', 'README.md'].map((file) => (
            <MenuTrigger key={file} trigger="contextMenu">
              <Pressable>
                <div role="button" tabIndex={0} style={rowStyle}>
                  {file}
                </div>
              </Pressable>
              <Menu
                size="small"
                onAction={(key): void => setLastAction(`${key} ${file}`)}
              >
                <MenuItem id="rename">Rename</MenuItem>
                <MenuItem id="duplicate">Duplicate</MenuItem>
                <MenuSeparator />
                <MenuItem id="delete" isDestructive>
                  Delete
                </MenuItem>
              </Menu>
            </MenuTrigger>
          ))}
        </ContextMenuArea>
        <Menu size="small" onAction={(key): void => setLastAction(`${key}`)}>
          <MenuItem id="new-file">New file</MenuItem>
          <MenuItem id="new-folder">New folder</MenuItem>
        </Menu>
      </MenuTrigger>
      <p>Last action: {lastAction}</p>
    </div>
  );
};

export const ContextMenu = {
  render: ContextMenuContent,
};
