import { TextLink } from '@cloud-editor-mono/images/assets/icons';
import clsx from 'clsx';
import { ReactElement } from 'react';

import styles from '../settings-section.module.scss';

export interface ExternalLinkProps {
  icon?: React.ReactNode;
  href: string;
  onOpenExternal: (url: string) => void;
  label?: string;
  className?: string;
  target?: string;
}

export const ExternalLink = ({
  icon,
  href,
  label,
  className,
  target = '_blank',
  onOpenExternal,
}: ExternalLinkProps): ReactElement => {
  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>): void => {
    e.preventDefault();
    onOpenExternal(href);
  };

  const linkIcon = icon ?? <TextLink />;

  return (
    <a
      href={href}
      target={target}
      aria-label={label}
      onClick={handleClick}
      rel="noreferrer"
      className={clsx(styles['settings-section-external-link'], className)}
    >
      {label}
      {linkIcon}
    </a>
  );
};
