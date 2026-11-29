import { useTranslation } from 'react-i18next';
import { Link, type LinkProps } from 'react-router';
import { cx } from '@lib/cx';
import { textLink } from './styles';

const newTabProps = { target: '_blank', rel: 'noopener noreferrer' } as const;

export interface TextLinkProps extends LinkProps {
  newTab?: boolean;
}

export function TextLink({ className, newTab = false, children, ...props }: TextLinkProps) {
  const { t } = useTranslation();
  return (
    <Link className={cx(textLink, className)} {...(newTab && newTabProps)} {...props}>
      {children}
      {newTab && <span className="sr-only">{t('status.opensInNewTab')}</span>}
    </Link>
  );
}
