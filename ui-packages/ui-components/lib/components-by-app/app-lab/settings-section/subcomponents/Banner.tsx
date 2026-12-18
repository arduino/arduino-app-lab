import clsx from 'clsx';
import React, { ReactElement } from 'react';

import styles from '../settings-section.module.scss';

export interface BannerProps {
  children: React.ReactNode;
  className?: string;
}

export const Banner = ({ children, className }: BannerProps): ReactElement => {
  return (
    <div className={clsx(styles['settings-section-banner'], className)}>
      {children}
    </div>
  );
};
