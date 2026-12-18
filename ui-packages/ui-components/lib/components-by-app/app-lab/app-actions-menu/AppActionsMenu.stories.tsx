import { Meta } from '@storybook/react-vite';
import { ReactElement, useState } from 'react';

import { AppActionsMenu, AppActionsMenuProps } from './AppActionsMenu';

export default {
  title: 'App Lab/AppActionsMenu',
  component: AppActionsMenu,
} as Meta<typeof AppActionsMenu>;

const AppActionsMenuContent = (
  props: Pick<AppActionsMenuProps, 'label' | 'variant'>,
): ReactElement => {
  const [lastAction, setLastAction] = useState('none');

  return (
    <div style={{ padding: '24px 280px 24px 24px', display: 'inline-block' }}>
      <AppActionsMenu
        {...props}
        onCreateApp={(): void => setLastAction('create')}
        onImportApp={(): void => setLastAction('import')}
      />
      <p>Last action: {lastAction}</p>
    </div>
  );
};

export const Icon = {
  render: (): ReactElement => (
    <AppActionsMenuContent label="Create or import App" />
  ),
};

export const Button = {
  render: (): ReactElement => (
    <AppActionsMenuContent label="Create new App" variant="button" />
  ),
};
