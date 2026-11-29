import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { cx } from '@lib/cx';

const MAIN_ID = 'conteudo';

export function SkipLink() {
  const { t } = useTranslation('nav');
  return (
    <a
      href={`#${MAIN_ID}`}
      className="rounded-field bg-surface text-role-text shadow-card sr-only px-4 py-3 font-semibold focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-50"
    >
      {t('skipToContent')}
    </a>
  );
}

export function MainContent({ className, children }: { className: string; children: ReactNode }) {
  return (
    <main id={MAIN_ID} tabIndex={-1} className={cx('mx-auto w-full focus-visible:outline-none', className)}>
      {children}
    </main>
  );
}
