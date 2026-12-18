import { AppDetailedInfo } from '@cloud-editor-mono/infrastructure';
import { Meta } from '@storybook/react-vite';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactElement, useState } from 'react';
import { IntlProvider } from 'react-intl';

import AppTitle from './AppTitle.feat';
import { AppTitleLogic } from './AppTitle.type';

export default {
  title: 'App Lab/AppTitle',
  component: AppTitle,
} as Meta<typeof AppTitle>;

const app = {
  id: 'blink',
  name: 'Blink LED',
  icon: '💡',
  status: 'stopped',
} as AppDetailedInfo;

const otherApp = { id: 'weather', name: 'Weather forecast' } as AppDetailedInfo;

const queryClient = new QueryClient();

const closedDialog = {
  open: false,
  onOpenChange: (): void => undefined,
};

const AppTitleContent = ({
  startsDefault,
}: {
  startsDefault: boolean;
}): ReactElement => {
  const [defaultApp, setDefaultApp] = useState<AppDetailedInfo | undefined>(
    startsDefault ? app : otherApp,
  );
  const [lastAction, setLastAction] = useState('none');

  const logic: AppTitleLogic = () => ({
    app: { ...app, default: defaultApp?.id === app.id },
    appStatus: 'stopped',
    name: app.name,
    editing: false,
    defaultApp,
    setAsDefaultApp: async (isSelected): Promise<void> =>
      setDefaultApp(isSelected ? app : undefined),
    openApp: (opened): void => setLastAction(`open ${opened.name}`),
    onAppNameChange: (): void => undefined,
    onAppAction: (action): void => setLastAction(action),
    onResetAppName: (): void => undefined,
    onRenameApp: (): void => undefined,
    onUpdateAppIcon: async (): Promise<boolean> => true,
    deleteAppDialogLogic: () => ({
      ...closedDialog,
      confirmAction: async (): Promise<boolean> => true,
    }),
    createAppDialogLogic: () => ({
      ...closedDialog,
      confirmAction: async (): Promise<boolean> => true,
      sendNotification: (): void => undefined,
    }),
    publishAppDialogLogic: () => ({
      ...closedDialog,
      onPublish: (): void => undefined,
      isLoading: false,
    }),
    exportAppDialogLogic: () => ({
      ...closedDialog,
      onExport: (): void => undefined,
      isLoading: false,
      error: undefined,
      reset: (): void => undefined,
    }),
    releaseInfoDialogLogic: () => closedDialog,
  });

  return (
    <QueryClientProvider client={queryClient}>
      <IntlProvider locale="en">
        <div style={{ padding: '24px' }}>
          <AppTitle appTitleLogic={logic} />
          <p>Last action: {lastAction}</p>
        </div>
      </IntlProvider>
    </QueryClientProvider>
  );
};

export const AnotherAppAtStartup = {
  render: (): ReactElement => <AppTitleContent startsDefault={false} />,
};

export const RunsAtStartup = {
  render: (): ReactElement => <AppTitleContent startsDefault />,
};
