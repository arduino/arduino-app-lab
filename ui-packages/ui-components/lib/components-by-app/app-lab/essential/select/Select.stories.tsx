import { Meta } from '@storybook/react-vite';
import React, { ReactElement, useState } from 'react';
import { Key } from 'react-aria-components';

import { Select, SelectProps } from './';

export default {
  title: 'App Lab Essential/Select',
  component: Select,
} as Meta<typeof Select>;

const sectionLabelStyle: React.CSSProperties = {
  fontSize: '11px',
  color: '#8a9499',
  fontWeight: 600,
};

const boards = [
  'Arduino Uno',
  'Arduino Nano',
  'Arduino Mega',
  'Arduino Leonardo',
  'Arduino Pro Mini',
  'Arduino Nano Every',
  'Arduino Nano 33 IoT',
  'Arduino Nano 33 BLE Sense',
  'Arduino Nano 33 BLE',
  'Arduino Nano 33 RP2040 Connect',
].map((board) => ({ id: board, label: board }));

const Variant = ({
  title,
  style,
  ...props
}: Partial<SelectProps> & {
  title: string;
  style?: React.CSSProperties;
}): ReactElement => {
  const [value, setValue] = useState<Key | null>(boards[0].id);

  return (
    <div
      style={{ display: 'flex', flexDirection: 'column', gap: '8px', ...style }}
    >
      <span style={sectionLabelStyle}>{title}</span>
      <Select
        label="Board"
        items={boards}
        value={value}
        onChange={setValue}
        {...props}
      />
    </div>
  );
};

// On the baseline surface, like the App Lab dialogs: the filled Select takes the below-1
// background, which is also the canvas colour.
const AllContent = (): ReactElement => (
  <div
    style={{
      display: 'flex',
      flexDirection: 'column',
      gap: '24px',
      width: '260px',
      padding: '16px',
      background: 'var(--surface-bg-baseline)',
    }}
  >
    <Variant title="Default (4 elements)" items={boards.slice(0, 4)} />
    <Variant title="Default (10 elements)" />
    <Variant title="No value" value={null} />
    <Variant title="Small" label={undefined} aria-label="Board" size="small" />
    <Variant title="Rounded" rounded />
    <Variant
      title="Error"
      error={new Error('Invalid selection')}
      style={{ paddingBottom: '20px' }}
    />
    <Variant
      title="On a below-1 surface"
      surface="below-1"
      style={{ padding: '8px', background: 'var(--surface-bg-below-1)' }}
    />
    <Variant title="Outlined" outlined />
    <Variant
      title="Outlined with error"
      outlined
      error={new Error('Invalid selection')}
      style={{ paddingBottom: '20px' }}
    />
    <Variant title="Disabled" isDisabled />
  </div>
);

export const AllVariants = (): ReactElement => <AllContent />;
