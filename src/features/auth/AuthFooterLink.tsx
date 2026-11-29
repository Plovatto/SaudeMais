import type { ComponentProps, ReactNode } from 'react';
import { TextLink } from '@components/ui';
import { hitArea } from '@components/ui/styles';
import { useLocalizedPath } from '@hooks/useLocalizedPath';
import { cx } from '@lib/cx';
import { isPlainClick, useAuthNavigate } from './auth-leave';

export function AuthLink({
  to,
  className,
  onClick,
  ...props
}: ComponentProps<typeof TextLink> & { to: string }) {
  const go = useAuthNavigate();
  const target = useLocalizedPath()(to);
  return (
    <TextLink
      to={target}
      viewTransition
      className={cx(hitArea, className)}
      onClick={(event) => {
        onClick?.(event);
        if (!isPlainClick(event)) return;
        event.preventDefault();
        void go(target);
      }}
      {...props}
    />
  );
}

export function AuthFooter({ children }: { children: ReactNode }) {
  return <p className="text-text-secondary text-center text-[0.8125rem]">{children}</p>;
}

export function AuthFooterLink({ question, label, to }: { question: string; label: string; to: string }) {
  return (
    <AuthFooter>
      {question} <AuthLink to={to}>{label}</AuthLink>
    </AuthFooter>
  );
}
