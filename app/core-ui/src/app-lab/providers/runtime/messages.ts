import { defineMessages } from 'react-intl';

export const messages = defineMessages({
  reloadStarted: {
    id: 'appLabRuntime.reloadStarted',
    defaultMessage: 'Reloading "{appName}"',
    description: 'Console line when a reload starts',
  },
  reloadFinished: {
    id: 'appLabRuntime.reloadFinished',
    defaultMessage: 'Reloaded in {seconds}s',
    description: 'Console line when a reload has finished',
  },
  appReloaded: {
    id: 'appLabRuntime.appReloaded',
    defaultMessage: '{appName} reloaded',
    description: 'Snackbar shown when the running App has reloaded',
  },
  appReloadFailed: {
    id: 'appLabRuntime.appReloadFailed',
    defaultMessage: '{appName} failed to reload',
    description: 'Snackbar shown when reloading the App failed',
  },
  reloadNeedsBoardUpdate: {
    id: 'appLabRuntime.reloadNeedsBoardUpdate',
    defaultMessage: 'You need to update your board to enable this feature',
    description: 'Snackbar shown when the board is too old to reload an App',
  },
  updateBoard: {
    id: 'appLabRuntime.updateBoard',
    defaultMessage: 'Update',
    description:
      'Action of the snackbar that asks the user to update the board',
  },
});
