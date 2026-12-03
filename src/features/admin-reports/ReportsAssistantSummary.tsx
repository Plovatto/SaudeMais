import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { LuSparkles } from 'react-icons/lu';
import type { AssistantPeriod, AssistantScope } from '@components/assistant/assistant-types';
import { formatPeriod } from '@components/assistant/cards/card-format';
import { InsightList } from '@components/assistant/cards/InsightsCard';
import { assistantError } from '@components/assistant/useAssistant';
import { Button, FormAlert, Reveal, Skeleton, Swap } from '@components/ui';
import { useReportsSummary } from './useReportsSummary';

const SKELETON_ROWS = 3;

function SummarySkeleton() {
  return (
    <ul aria-hidden className="flex flex-col gap-3.5">
      {Array.from({ length: SKELETON_ROWS }, (_, index) => (
        <li key={index} className="flex items-start gap-3">
          <Skeleton className="size-7 shrink-0" />
          <div className="flex flex-1 flex-col gap-2 pt-1">
            <Skeleton className="h-3 w-2/3" />
            <Skeleton className="h-2.5 w-full" />
          </div>
        </li>
      ))}
    </ul>
  );
}

export interface ReportsAssistantSummaryProps {
  scope: AssistantScope;
  period: AssistantPeriod;
  locked: boolean;
  lockedHint?: string | undefined;
}

export function ReportsAssistantSummary({ scope, period, locked, lockedHint }: ReportsAssistantSummaryProps) {
  const { t } = useTranslation('assistant');
  const titleId = useId();
  const hintId = useId();
  const { insights, generate, generating, error } = useReportsSummary(scope, period);
  const range = formatPeriod(period);
  const hint = locked ? lockedHint : undefined;
  const state = insights ? (insights.items.length > 0 ? 'ready' : 'empty') : generating ? 'loading' : 'idle';
  return (
    <section
      aria-labelledby={titleId}
      aria-busy={generating}
      className="rounded-tile border-border from-role-soft/70 to-surface mb-5 flex flex-col gap-3.5 border bg-linear-to-b p-3.5"
    >
      <header className="flex items-start gap-3">
        <span
          aria-hidden
          className="bg-surface text-role-text shadow-card grid size-8 shrink-0 place-items-center rounded-[10px] [&_svg]:size-4"
        >
          <LuSparkles />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h3 id={titleId} className="text-text text-[0.9375rem] leading-snug font-semibold">
            {t('reports.summary.title')}
          </h3>
          <p className="text-text-secondary text-xs leading-relaxed">
            {t('reports.summary.intro', { period: range })}
          </p>
        </div>
      </header>
      <Swap state={state}>
        {insights ? (
          insights.items.length > 0 ? (
            <InsightList items={insights.items} askLabel={t('reports.summary.explore')} />
          ) : (
            <p className="text-text-secondary text-[0.8125rem]">{t('reports.summary.empty')}</p>
          )
        ) : generating ? (
          <SummarySkeleton />
        ) : (
          <div className="flex flex-col items-start gap-2">
            <Button
              size="sm"
              variant="soft"
              icon={<LuSparkles />}
              disabled={locked}
              aria-describedby={hint ? hintId : undefined}
              onClick={generate}
            >
              {t('reports.summary.generate')}
            </Button>
            <Reveal value={hint}>
              {(text) => (
                <p id={hintId} className="text-text-muted text-xs">
                  {text}
                </p>
              )}
            </Reveal>
          </div>
        )}
      </Swap>
      <Reveal value={error} className="[--reveal-gap:--spacing(3.5)]">
        {(shown) => <FormAlert>{assistantError(shown)}</FormAlert>}
      </Reveal>
      <p aria-live="polite" className="sr-only">
        {generating
          ? t('reports.summary.generating')
          : (insights?.items.map((item) => `${item.title}. ${item.text}`).join(' ') ?? '')}
      </p>
    </section>
  );
}
