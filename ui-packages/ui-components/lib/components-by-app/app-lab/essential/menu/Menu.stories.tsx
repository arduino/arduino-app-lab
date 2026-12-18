import {
  Bin,
  Download,
  Duplicate,
  Pencil,
  Upload,
} from '@cloud-editor-mono/images/assets/icons';
import { Meta } from '@storybook/react-vite';
import { ReactElement, ReactNode, useState } from 'react';
import { Selection } from 'react-aria-components';

import { Badge, BadgeSize, BadgeVariant } from '../badge';
import {
  Menu,
  MenuHeader,
  MenuItem,
  MenuSection,
  MenuSeparator,
  MenuSize,
} from './';

export default {
  title: 'App Lab Essential/Menu',
  component: Menu,
} as Meta<typeof Menu>;

const sectionLabelStyle: React.CSSProperties = {
  fontSize: '11px',
  color: '#8a9499',
  fontWeight: 600,
};

const surfaceStyle: React.CSSProperties = {
  width: '240px',
  padding: '4px',
  borderRadius: '8px',
  backgroundColor: 'var(--component-bg-above)',
};

const sizes: MenuSize[] = ['default', 'small'];

const BothSizes = ({
  children,
}: {
  children: (size: MenuSize) => ReactNode;
}): ReactElement => (
  <div style={{ display: 'flex', gap: '48px', padding: '24px' }}>
    {sizes.map((size) => (
      <div
        key={size}
        style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}
      >
        <span style={sectionLabelStyle}>{size}</span>
        <div style={surfaceStyle}>{children(size)}</div>
      </div>
    ))}
  </div>
);

export const WithIcons = {
  render: (): ReactElement => (
    <BothSizes>
      {(size): ReactElement => (
        <Menu aria-label="App actions" size={size}>
          <MenuItem id="rename" icon={Pencil}>
            Rename
          </MenuItem>
          <MenuItem id="duplicate" icon={Duplicate}>
            Duplicate
          </MenuItem>
          <MenuItem id="release" icon={Upload} isDisabled>
            Create release
          </MenuItem>
          <MenuItem id="export" icon={Download}>
            Export App
          </MenuItem>
          <MenuSeparator />
          <MenuItem id="delete" icon={Bin} isDestructive>
            Delete
          </MenuItem>
        </Menu>
      )}
    </BothSizes>
  ),
};

export const WithoutIcons = {
  render: (): ReactElement => (
    <BothSizes>
      {(size): ReactElement => (
        <Menu aria-label="Add" size={size}>
          <MenuItem id="file">Create file</MenuItem>
          <MenuItem id="folder">Create new folder</MenuItem>
          <MenuItem id="import">Import file</MenuItem>
          <MenuSeparator />
          <MenuItem id="sketch">Add sketch folder</MenuItem>
          <MenuItem id="brick">Add Brick</MenuItem>
        </Menu>
      )}
    </BothSizes>
  ),
};

const SelectionMenu = ({ size }: { size: MenuSize }): ReactElement => {
  const [selected, setSelected] = useState<Selection>(new Set(['usb']));

  return (
    <Menu
      aria-label="HAT type"
      size={size}
      selectionMode="single"
      disallowEmptySelection
      selectedKeys={selected}
      onSelectionChange={setSelected}
    >
      <MenuItem id="audio">Audio Codec Zero</MenuItem>
      <MenuItem id="automation">Automation HAT</MenuItem>
      <MenuItem id="usb">USB HAT</MenuItem>
      <MenuItem id="precision">High Precision HAT</MenuItem>
    </Menu>
  );
};

export const SingleSelection = {
  render: (): ReactElement => (
    <BothSizes>
      {(size): ReactElement => <SelectionMenu size={size} />}
    </BothSizes>
  ),
};

export const SectionsAndDetails = {
  render: (): ReactElement => (
    <BothSizes>
      {(size): ReactElement => (
        <Menu aria-label="Edit" size={size}>
          <MenuSection>
            <MenuHeader>Clipboard</MenuHeader>
            <MenuItem id="copy" shortcut="⌘C">
              Copy
            </MenuItem>
            <MenuItem id="paste" shortcut="⌘V" isDisabled>
              Paste
            </MenuItem>
          </MenuSection>
          <MenuSeparator />
          <MenuSection>
            <MenuHeader>Release</MenuHeader>
            <MenuItem id="release" description="v1.2.0">
              Create release
            </MenuItem>
            <MenuItem
              id="latest"
              trailing={
                <Badge
                  variant={BadgeVariant.Positive}
                  size={size === 'small' ? BadgeSize.Small : BadgeSize.Default}
                >
                  Latest
                </Badge>
              }
            >
              v1.1.0
            </MenuItem>
          </MenuSection>
        </Menu>
      )}
    </BothSizes>
  ),
};
