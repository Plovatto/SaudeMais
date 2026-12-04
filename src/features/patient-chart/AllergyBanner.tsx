import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { LuShieldAlert, LuShieldCheck, LuShieldQuestion, LuShieldX } from 'react-icons/lu';
import { SEVERITY_TONE, type Allergy } from '@components/clinical-lists/clinical-types';
import { Button, Skeleton, StatusChip, Swap } from '@components/ui';
import { softTones } from '@components/ui/styles';
import { cx } from '@lib/cx';
import type { ClinicalSummary } from '@components/clinical-lists/clinical-lookup-api';

const SEVERITY_RANK: Record<Allergy['severity'], number> = { severe: 0, moderate: 1, mild: 2 };

function AllergyChips({ items }: { items: readonly Allergy[] }) {
  const { t } = useTranslation('clinicalLists');
  const sorted = [...items].sort((a, b) => SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity]);
  return (
    <ul className="flex flex-wrap gap-1.5" aria-label={t('banner.list')}>
      {sorted.map((allergy) => {
        const reported = allergy.confirmedBy === null;
        return (
          <li key={allergy.id}>
            <StatusChip
              tone={SEVERITY_TONE[allergy.severity]}
              className={cx(
                allergy.severity === 'severe' && 'font-bold',
                reported && 'outline-1 -outline-offset-1 outline-current/60 outline-dashed',
              )}
            >
              {t('banner.entry', {
                substance: allergy.substance,
                severity: t(`severities.${allergy.severity}`).toLowerCase(),
              })}
              {reported && <span className="sr-only"> ({t('reported')})</span>}
            </StatusChip>
          </li>
        );
      })}
    </ul>
  );
}

type BannerState = 'error' | 'loading' | ClinicalSummary['allergies']['state'];

const ICONS = {
  no_known_allergies: LuShieldCheck,
  unknown: LuShieldQuestion,
  error: LuShieldX,
} as const;

export interface AllergyBannerProps {
  summary: ClinicalSummary | undefined;
  failed: boolean;
  onRetry: () => void;
  action?: ReactNode;
}

export function AllergyBanner({ summary, failed, onRetry, action }: AllergyBannerProps) {
  const { t } = useTranslation('clinicalLists');
  const allergies = summary?.allergies;
  const state: BannerState = allergies?.state ?? (failed ? 'error' : 'loading');
  const severe = allergies?.items.some((item) => item.severity === 'severe') ?? false;
  const Icon = state in ICONS ? ICONS[state as keyof typeof ICONS] : LuShieldAlert;
  const alarming = severe || state === 'error';
  return (
    <section
      aria-label={t('banner.label')}
      className={cx(
        'rounded-card flex items-center gap-3 border px-4 py-3 transition-colors duration-(--duration-slow) lg:px-5',
        alarming ? 'border-danger/40 bg-danger-soft' : 'border-border bg-surface shadow-card',
      )}
    >
      <span
        aria-hidden
        className={cx(
          'inline-grid size-9 shrink-0 place-items-center rounded-full [&_svg]:size-[18px]',
          alarming
            ? 'bg-surface text-danger-text'
            : softTones[
                state === 'no_known_allergies' ? 'success' : state === 'loading' ? 'neutral' : 'warning'
              ],
        )}
      >
        <Icon />
      </span>
      <div className="flex min-w-0 flex-1 flex-col items-start gap-1.5 sm:flex-row sm:items-center sm:gap-3">
        <h2 className="text-text shrink-0 text-sm font-semibold">{t('banner.title')}</h2>
        <Swap state={state}>
          {state === 'loading' ? (
            <Skeleton className="h-5 w-48" />
          ) : state === 'error' ? (
            <span className="flex flex-wrap items-center gap-2" role="alert">
              <StatusChip tone="danger">{t('banner.error')}</StatusChip>
              <Button variant="ghost" size="sm" onClick={onRetry}>
                {t('banner.retry')}
              </Button>
            </span>
          ) : allergies?.state === 'has_allergies' ? (
            <AllergyChips items={allergies.items} />
          ) : (
            <StatusChip tone={state === 'no_known_allergies' ? 'success' : 'warning'}>
              {t(`allergyState.${state === 'no_known_allergies' ? 'no_known_allergies' : 'unknown'}`)}
            </StatusChip>
          )}
        </Swap>
      </div>
      {action}
    </section>
  );
}
