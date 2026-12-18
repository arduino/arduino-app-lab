import { CloseX as CloseXIcon } from '@cloud-editor-mono/images/assets/icons';
import clsx from 'clsx';
import { ForwardedRef, forwardRef, ReactNode } from 'react';
import {
  Button,
  Dialog,
  Heading,
  Modal,
  ModalOverlay,
} from 'react-aria-components';

import { ModalBody, ModalContent, ModalFooter } from '../../../essential/modal';
import modalStyles from '../../../essential/modal/blocks/index.module.scss';
import styles from './app-lab-dialog.module.scss';

type AppLabDialogStyles = {
  root?: string;
  content?: string;
  header?: string;
  body?: string;
  footer?: string;
  bottomExtension?: string;
  closeButton?: string;
};

type AppLabDialogProps = {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  title?: ReactNode;
  children?: ReactNode;
  classes?: AppLabDialogStyles;
  footer?: ReactNode;
  bottomExtension?: ReactNode;
  onSubmit?: () => unknown;
  closeable?: boolean;
  isDismissable?: boolean;
  'aria-label'?: string;
};

export const AppLabDialog = forwardRef(
  (props: AppLabDialogProps, ref: ForwardedRef<HTMLDivElement>) => {
    const {
      open,
      onOpenChange,
      closeable = true,
      isDismissable = closeable,
      children,
      classes = {},
      title,
      footer,
      onSubmit,
      bottomExtension,
      'aria-label': ariaLabel,
    } = props;

    return (
      <ModalOverlay
        isOpen={open}
        onOpenChange={onOpenChange}
        isDismissable={isDismissable}
        isKeyboardDismissDisabled={!isDismissable}
        className={clsx(modalStyles['Modal--overlay'], styles['overlay'])}
      >
        <Modal className={styles['modal']}>
          <Dialog
            ref={ref}
            aria-label={ariaLabel}
            className={clsx(
              modalStyles['Modal'],
              styles['app-lab-dialog'],
              classes.root,
            )}
          >
            <ModalContent
              className={clsx(
                styles['app-lab-dialog-content'],
                classes.content,
              )}
            >
              <form
                onSubmit={(e): void => {
                  e.preventDefault();
                  onSubmit?.();
                }}
                style={{ display: 'contents' }}
              >
                <button type="submit" style={{ display: 'none' }}>
                  Submit
                </button>
                {title ? (
                  <div
                    className={clsx(
                      styles['app-lab-dialog-header'],
                      classes.header,
                    )}
                  >
                    <Heading slot="title" level={2}>
                      {title}
                    </Heading>
                    {closeable ? (
                      <Button
                        slot="close"
                        className={clsx(
                          styles['app-lab-dialog-header-close'],
                          classes.closeButton,
                        )}
                      >
                        <CloseXIcon />
                      </Button>
                    ) : null}
                  </div>
                ) : null}
                <ModalBody
                  className={clsx(styles['app-lab-dialog-body'], classes.body)}
                >
                  {children}
                </ModalBody>
                {footer ? (
                  <ModalFooter
                    className={clsx(
                      styles['app-lab-dialog-footer'],
                      classes.footer,
                    )}
                  >
                    {footer}
                  </ModalFooter>
                ) : null}
              </form>
            </ModalContent>
            {bottomExtension ? (
              <div
                className={clsx(
                  styles['app-lab-dialog-bottom-extension'],
                  classes.bottomExtension,
                )}
              >
                {bottomExtension}
              </div>
            ) : null}
          </Dialog>
        </Modal>
      </ModalOverlay>
    );
  },
);

AppLabDialog.displayName = 'AppLabDialog';
