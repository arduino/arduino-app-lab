import {
  ChevronDown,
  CloudConnectorIllustration as CloudConnectorIllustrationIcon,
  TriangleSharp,
} from '@cloud-editor-mono/images/assets/icons';
import { appLabCloudConnectorOrganization } from '@cloud-editor-mono/images/assets/images/images-by-app/app-lab';
import {
  CLOUD_CONNECTOR_PRIVATE_ORGANIZATION_ID,
  CloudConnectorOrganization,
} from '@cloud-editor-mono/infrastructure';
import clsx from 'clsx';
import { ReactElement, useEffect, useState } from 'react';
import { Pressable } from 'react-aria-components';

import { getInitials } from '../../../common/utils';
import {
  Button,
  Menu,
  MenuItem,
  MenuTrigger,
} from '../../../components-by-app/app-lab';
import { useI18n } from '../../../i18n/useI18n';
import { Medium, XSmall, XXSmall, XXXSmall } from '../../../typography';
import { AppLabDialog } from '../app-lab-dialog/AppLabDialog';
import { cloudConnectorConnectDialogMessages as messages } from '../messages';
import styles from './cloud-connector-connect-dialog.module.scss';

const organizationBackgroundAvatar = (
  orgName: string,
): { [x: string]: boolean } => {
  return {
    [styles['organizations-avatar-fallback--pro']]: orgName === 'pro',
    [styles['organizations-avatar-fallback--edu']]: orgName === 'edu',
  };
};

// The name's first letter, or the email's when there is no name.
const personalSpaceInitial = (
  userName?: string,
  userEmail?: string,
): string | undefined => {
  const source = userName?.trim() || userEmail?.trim();
  return source ? source.charAt(0).toUpperCase() : undefined;
};

const organizationAvatar = (
  organization: CloudConnectorOrganization,
  userName?: string,
  userEmail?: string,
): ReactElement => {
  if (organization.logo) {
    return (
      <img
        className={clsx(
          styles['organizations-avatar-fallback'],
          organizationBackgroundAvatar(organization.space),
        )}
        /* background color is useful with images with transparency */
        src={organization.logo}
        alt={organization.name}
      />
    );
  }

  const initials =
    (organization.id === CLOUD_CONNECTOR_PRIVATE_ORGANIZATION_ID &&
      personalSpaceInitial(userName, userEmail)) ||
    getInitials(organization.name);

  return (
    <div
      role="img"
      aria-label={organization.name}
      className={clsx(
        styles['organizations-avatar-fallback'],
        organizationBackgroundAvatar(organization.space),
      )}
    >
      {initials}
    </div>
  );
};

export type CloudConnectorConnectDialogLogic = () => {
  open: boolean;
  isConnected: boolean;
  loggedIn: boolean;
  userName?: string;
  userEmail?: string;
  organizations: CloudConnectorOrganization[];
  connect: () => void;
  login: () => void;
  confirmAction: (organization: CloudConnectorOrganization) => Promise<void>;
  onOpenChange: (open: boolean) => void;
};

type CloudConnectorConnectDialogProps = {
  logic: CloudConnectorConnectDialogLogic;
};

export const CloudConnectorConnectDialog: React.FC<
  CloudConnectorConnectDialogProps
> = ({ logic }: CloudConnectorConnectDialogProps) => {
  const [networkRequested, setNetworkRequested] = useState(false);
  const [loginRequested, setLoginRequested] = useState(false);
  const [introView, setIntroView] = useState(true);
  const [selectedOrganization, setSelectedOrganization] =
    useState<CloudConnectorOrganization | null>(null);

  const {
    open,
    isConnected,
    loggedIn,
    userName,
    userEmail,
    organizations,
    login,
    connect,
    confirmAction,
    onOpenChange,
  } = logic();

  const { formatMessage } = useI18n();

  useEffect(() => {
    setIntroView(true);
    setLoginRequested(false);
  }, [open]);

  useEffect(() => {
    if (organizations.length) {
      setSelectedOrganization(organizations[0]);
    } else {
      setSelectedOrganization(null);
    }
  }, [open, organizations]);

  useEffect(() => {
    if (isConnected && networkRequested) {
      setNetworkRequested(false);
      onOpenChange(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isConnected, networkRequested]);

  useEffect(() => {
    if (loggedIn && loginRequested) {
      setIntroView(false);
    }
  }, [loggedIn, loginRequested]);

  const connectToWifi = (): void => {
    setNetworkRequested(true);
    connect();
  };

  const continueTo = (): void => {
    if (!loggedIn) {
      setLoginRequested(true);
      login();
    } else {
      setIntroView(false);
    }
  };

  const confirm = (): void => {
    if (!selectedOrganization) return;
    confirmAction(selectedOrganization);
  };

  return (
    <AppLabDialog
      open={open}
      onOpenChange={onOpenChange}
      title={formatMessage(messages.dialogTitle)}
      footer={
        !isConnected ? (
          <Button onClick={connectToWifi}>
            {formatMessage(messages.networkButton)}
          </Button>
        ) : introView ? (
          <Button onClick={continueTo}>
            {formatMessage(messages.continueButton)}
          </Button>
        ) : (
          <Button onClick={confirm}>
            {formatMessage(messages.confirmButton)}
          </Button>
        )
      }
      classes={{
        body: styles['body'],
      }}
    >
      {!isConnected ? (
        <div className={styles['body-wrapper-network']}>
          <TriangleSharp className={styles['network-icon']} />
          <Medium className={styles['body-title']}>
            {formatMessage(messages.networkTitle)}
          </Medium>
          <XSmall className={styles['body-description']}>
            {formatMessage(messages.networkDescription)}
          </XSmall>
        </div>
      ) : introView ? (
        <div className={styles['body-wrapper']}>
          <CloudConnectorIllustrationIcon className={styles['body-icon']} />
          <div className={styles['body-content']}>
            <Medium className={styles['body-title']}>
              {formatMessage(messages.dialogBodyTitle)}
            </Medium>
            <XSmall className={styles['body-description']}>
              {formatMessage(messages.dialogBodyDescription, {
                bold: (text: string) => <b>{text}</b>,
              })}
            </XSmall>
          </div>
        </div>
      ) : (
        <div
          className={clsx(styles['body-content'], styles['body-content-full'])}
        >
          <Medium className={styles['body-title']}>
            {formatMessage(messages.dialogBodyTitle)}
          </Medium>
          <XSmall className={styles['body-description']}>
            {formatMessage(messages.dialogBodyDescription2)}
          </XSmall>
          <MenuTrigger
            placement="bottom start"
            maxHeight={200}
            popoverClassName={styles['organizations-popover']}
          >
            <Pressable>
              <div
                role="button"
                tabIndex={0}
                aria-label={selectedOrganization?.name}
                className={styles['organizations-select']}
              >
                <div className={styles['organizations-select-icon']}>
                  {selectedOrganization
                    ? organizationAvatar(
                        selectedOrganization,
                        userName,
                        userEmail,
                      )
                    : appLabCloudConnectorOrganization}
                </div>
                <div className={styles['organizations-select-info']}>
                  <XSmall className={styles['organizations-select-info-name']}>
                    {selectedOrganization?.name}
                  </XSmall>
                  <XXSmall className={styles['organizations-select-info-type']}>
                    {selectedOrganization?.type}
                  </XXSmall>
                </div>
                <ChevronDown
                  aria-hidden="true"
                  className={styles['organizations-select-chevron']}
                />
              </div>
            </Pressable>
            <Menu
              selectionMode="single"
              selectedKeys={
                selectedOrganization ? [selectedOrganization.id] : []
              }
              onAction={(key): void => {
                const organization = organizations.find(
                  (org) => org.id === key,
                );
                if (organization) {
                  setSelectedOrganization(organization);
                }
              }}
            >
              {organizations.map((organization) => (
                <MenuItem
                  key={organization.id}
                  id={organization.id}
                  textValue={organization.name}
                >
                  <span className={styles['organizations-select-item']}>
                    <span className={styles['organizations-select-item-icon']}>
                      {organizationAvatar(organization, userName, userEmail)}
                    </span>
                    <span className={styles['organizations-select-item-info']}>
                      <XXSmall
                        className={styles['organizations-select-item-name']}
                      >
                        {organization.name}
                      </XXSmall>
                      <XXXSmall
                        className={
                          styles['organizations-select-item-description']
                        }
                      >
                        {organization.type}
                      </XXXSmall>
                    </span>
                  </span>
                </MenuItem>
              ))}
            </Menu>
          </MenuTrigger>
        </div>
      )}
    </AppLabDialog>
  );
};
