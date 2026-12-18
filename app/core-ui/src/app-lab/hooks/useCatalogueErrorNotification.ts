import { dismissSnackbar } from '@cloud-editor-mono/ui-components/lib/components-by-app/app-lab';
import { useEffect, useRef } from 'react';

import { sendAppLabNotification } from '../features/notifications';

interface UseCatalogueErrorNotificationParams {
  // Prefix of the snackbar id, one per catalogue.
  id: string;
  message: string;
  actionText: string;
  isPending: boolean;
  isError: boolean;
  // react-query's errorUpdateCount: a new value means a new failure.
  errorCount: number;
  retry: () => void;
}

// Reports a failed catalogue request in an error snackbar whose action runs
// the request again. A retry that fails again shows it again. The snackbar
// closes after 10 s, or earlier when the request succeeds, a retry starts or
// the catalogue closes.
export const useCatalogueErrorNotification = ({
  id,
  message,
  actionText,
  isPending,
  isError,
  errorCount,
  retry,
}: UseCatalogueErrorNotificationParams): void => {
  // The snackbar outlives the render that showed it, so its action reads the
  // latest retry.
  const retryRef = useRef(retry);
  retryRef.current = retry;

  useEffect(() => {
    if (isPending || !isError) {
      return;
    }
    // Each failure needs its own id. Sonner merges a toast into a closing one
    // with the same id, and the merged toast closes too.
    const toastId = `${id}-${errorCount}`;
    sendAppLabNotification({
      id: toastId,
      variant: 'error',
      duration: 10000,
      message,
      actions: [
        {
          text: actionText,
          onClick: ({ dismiss }): void => {
            dismiss();
            retryRef.current();
          },
        },
      ],
    });
    return () => dismissSnackbar(toastId);
  }, [id, message, actionText, isPending, isError, errorCount]);
};
