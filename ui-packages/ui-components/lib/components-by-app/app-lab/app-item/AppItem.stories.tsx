import { Meta } from '@storybook/react-vite';
import { ReactElement, useState } from 'react';

import AppItem from './AppItem';
import { AppItemProps } from './AppItem.type';

export default {
  title: 'App Lab/AppItem',
  component: AppItem,
} as Meta<typeof AppItem>;

const log =
  (action: string): (() => void) =>
  (): void =>
    console.info(action);

const AppItemContent = (props: Partial<AppItemProps>): ReactElement => {
  const [isDefault, setIsDefault] = useState(false);

  return (
    <div style={{ width: '360px', padding: '24px' }}>
      <AppItem
        id="blink"
        name="Blink LED"
        description="Blinks the onboard LED every second."
        icon="💡"
        status="running"
        isDefault={isDefault}
        onOpen={log('open')}
        onRename={log('rename')}
        onDuplicate={log('duplicate')}
        onExport={log('export')}
        onCreateRelease={log('create release')}
        onSetAsDefault={(): void => setIsDefault((value) => !value)}
        onDelete={log('delete')}
        {...props}
      />
    </div>
  );
};

export const WithActions = {
  render: (): ReactElement => <AppItemContent />,
};

export const ReleaseInProgress = {
  render: (): ReactElement => (
    <AppItemContent createReleaseDisabledReason="A release of this App is being created." />
  ),
};

export const Example = {
  render: (): ReactElement => (
    <AppItemContent example onRename={undefined} onDelete={undefined} />
  ),
};
