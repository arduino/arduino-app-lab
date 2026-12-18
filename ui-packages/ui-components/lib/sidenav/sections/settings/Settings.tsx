import { Config } from '@cloud-editor-mono/common';
import { ReactElement } from 'react';

import styles from './settings.module.scss';
import SettingsContent from './SettingsContent';

export function Settings(): ReactElement {
  return (
    <>
      <SettingsContent />
      <div className={styles.version}>{`Version: ${Config.APP_VERSION}`}</div>
    </>
  );
}
