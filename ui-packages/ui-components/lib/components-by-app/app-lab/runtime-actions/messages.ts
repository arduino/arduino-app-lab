import { defineMessages } from 'react-intl';

export const messages = defineMessages({
  reload: {
    id: 'appLabRuntimeActions.reload',
    defaultMessage: 'Reload',
    description:
      'Label of the button that applies the latest changes to the running App',
  },
  reloadTooltip: {
    id: 'appLabRuntimeActions.reloadTooltip',
    defaultMessage: 'Applies your latest changes to the running App.',
    description: 'Tooltip of the Reload button',
  },
  reloading: {
    id: 'appLabRuntimeActions.reloading',
    defaultMessage: 'Reloading...',
    description: 'Header status while the running App reloads',
  },
  done: {
    id: 'appLabRuntimeActions.done',
    defaultMessage: 'Done',
    description: 'Header status when running or reloading the App has finished',
  },
  failed: {
    id: 'appLabRuntimeActions.failed',
    defaultMessage: 'Failed',
    description:
      'Header status when running, stopping or reloading the App failed',
  },
});
