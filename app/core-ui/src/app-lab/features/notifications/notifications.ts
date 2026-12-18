import {
  snackbar,
  SnackbarProps,
} from '@cloud-editor-mono/ui-components/lib/components-by-app/app-lab';

import styles from './notifications.module.scss';

export const sendAppLabNotification = (
  props: Omit<SnackbarProps, 'onClose' | 'toastId'> & {
    duration?: number;
    // A fixed id replaces the snackbar on screen instead of adding another.
    id?: string;
  },
): void => {
  const { duration, id, ...rest } = props;
  snackbar({
    ...rest,
    className: styles['snackbar'],
    opts:
      duration || id
        ? { ...(duration && { duration }), ...(id && { id }) }
        : undefined,
  });
};
