import { Bell, Stop } from '@cloud-editor-mono/images/assets/icons';
import { Meta } from '@storybook/react-vite';
import { ReactElement } from 'react';

import { Banner } from './';

export default {
  title: 'App Lab Essential/Banner',
  component: Banner,
} as Meta<typeof Banner>;

const sectionLabelStyle: React.CSSProperties = {
  fontSize: '11px',
  color: '#8a9499',
  fontWeight: 600,
};

// All banner types: waiting, loading (indeterminate), loading with progress.
export const Waiting = () => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
    <span style={sectionLabelStyle}>Waiting</span>
    <Banner
      type="waiting"
      title="Waiting for board"
      description="Please connect your board to continue."
    />
  </div>
);

export const Loading = () => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
    <span style={sectionLabelStyle}>Loading (indeterminate)</span>
    <Banner type="loading" title="Loading…" />
  </div>
);
export const LoadingWithProgress = () => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
    <span style={sectionLabelStyle}>Loading (with progress)</span>
    <Banner type="loading" title="Uploading sketch" progress={45} />
  </div>
);

export const OperationWithActions = (): ReactElement => (
  <div
    style={{ display: 'flex', flexDirection: 'column', gap: '8px', width: 320 }}
  >
    <span style={sectionLabelStyle}>Operation with actions</span>
    <Banner
      type="operation"
      title="Creating 2 releases"
      description="You can keep working while they are created."
      rows={[
        { id: 'a', label: 'Weather forecast 1.2.0', progress: 40 },
        { id: 'b', label: 'Object detection 0.3.1' },
      ]}
      actions={[
        {
          id: 'stop-a',
          label: 'Stop Weather forecast 1.2.0 with a very long release name',
          icon: Stop,
          isDestructive: true,
          onSelect: (): void => console.info('stop a'),
        },
        {
          id: 'hide',
          label: 'Hide',
          icon: Bell,
          onSelect: (): void => console.info('hide'),
        },
      ]}
    />
  </div>
);
