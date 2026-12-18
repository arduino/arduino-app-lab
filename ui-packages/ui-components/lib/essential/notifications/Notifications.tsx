import 'react-toastify/dist/ReactToastify.css';

import { Bounce, ToastContainer } from 'react-toastify';

import styles from './notifications.module.scss';
import { NotificationsLogic } from './notifications.type';
import { useToastNotificationDismissal } from './useToastNotificationDismissal';
import { useToastNotifications } from './useToastNotifications';

interface NotificationsProps {
  notificationLogic: NotificationsLogic;
}

const Notifications: React.FC<NotificationsProps> = (
  props: NotificationsProps,
) => {
  const { notificationLogic } = props;

  const { latestToastNotification, latestToastDismissal } = notificationLogic();

  useToastNotifications(latestToastNotification);
  useToastNotificationDismissal(latestToastDismissal);

  // react-toastify 9 sets these through `defaultProps` on a forwardRef
  // component. React 19's JSX runtime ignores `defaultProps` on anything but
  // a class, and without `transition` every toast renders an undefined type.
  return (
    <ToastContainer
      transition={Bounce}
      pauseOnHover={true}
      pauseOnFocusLoss={true}
      draggable={true}
      draggablePercent={80}
      draggableDirection="x"
      role="alert"
      theme="light"
      className={styles.container}
      toastClassName={styles.toast}
      closeButton={false}
      autoClose={false}
      hideProgressBar={true}
      position="bottom-center"
      closeOnClick={false}
    />
  );
};

export default Notifications;
