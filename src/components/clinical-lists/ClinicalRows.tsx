import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { LuActivity, LuPill, LuShieldAlert } from 'react-icons/lu';
import { Menu, type MenuItem, SettingRow, StatusChip } from '@components/ui';
import { softTones, tile, type SoftTone } from '@components/ui/styles';
import { cx } from '@lib/cx';
import { formatDate, todayInSaoPaulo } from '@lib/date';
import { SEVERITY_TONE, type Allergy, type Medication, type Problem } from './clinical-types';

export interface ClinicalRowProps {
  icon: ReactNode;
  tone: SoftTone;
  dashed?: boolean;
  title: ReactNode;
  titleClassName?: string;
  details: readonly (string | null | undefined | false)[];
  note?: string | null | undefined;
  chips?: ReactNode;
  actions?: readonly MenuItem[] | undefined;
  actionsLabel?: string;
}

const nowrapDates = (text: string) => text.replace(/ (\d{2}\/\d{2}\/\d{4})/g, ' $1');

export function ClinicalRow({
  icon,
  tone,
  dashed = false,
  title,
  titleClassName,
  details,
  note,
  chips,
  actions,
  actionsLabel = '',
}: ClinicalRowProps) {
  const detail = details
    .filter(Boolean)
    .map((part) => nowrapDates(String(part)))
    .join(' · ');
  return (
    <SettingRow
      className="items-start gap-x-3.5 px-4 py-3.5 lg:px-5"
      leading={
        <span
          aria-hidden
          className={cx(
            tile,
            softTones[tone],
            dashed && 'border border-dashed border-current/50 bg-transparent',
          )}
        >
          {icon}
        </span>
      }
      title={title}
      titleClassName={cx('break-words', titleClassName)}
      meta={
        <span className="flex flex-col gap-1.5">
          {detail && <span className="break-words">{detail}</span>}
          {note && <span className="text-text-muted text-xs break-words">{note}</span>}
          {chips && <span className="flex flex-wrap gap-1.5 empty:hidden">{chips}</span>}
        </span>
      }
      trailing={
        actions && actions.length > 0 ? (
          <span className="-my-1 shrink-0 self-start">
            <Menu label={actionsLabel} items={actions} />
          </span>
        ) : null
      }
    />
  );
}

export function ReportedChip({ reported }: { reported: boolean }) {
  const { t } = useTranslation('clinicalLists');
  return reported ? <StatusChip tone="warning">{t('reported')}</StatusChip> : null;
}

interface RowProps<T> {
  entry: T;
  actions?: readonly MenuItem[] | undefined;
}

export function AllergyRow({ entry, actions }: RowProps<Allergy>) {
  const { t } = useTranslation('clinicalLists');
  return (
    <ClinicalRow
      icon={<LuShieldAlert />}
      tone={SEVERITY_TONE[entry.severity]}
      title={entry.substance}
      details={[t(`categories.${entry.category}`), entry.reaction]}
      actions={actions}
      actionsLabel={t('actions.label', { name: entry.substance })}
      chips={
        <>
          <StatusChip tone={SEVERITY_TONE[entry.severity]}>{t(`severities.${entry.severity}`)}</StatusChip>
          <ReportedChip reported={entry.confirmedBy === null} />
        </>
      }
    />
  );
}

export function MedicationRow({ entry, actions }: RowProps<Medication>) {
  const { t } = useTranslation('clinicalLists');
  const stopped = entry.status === 'stopped';
  const when =
    stopped && entry.stoppedOn
      ? t('medications.stoppedOn', { date: formatDate(entry.stoppedOn) })
      : entry.startedOn && t('medications.since', { date: formatDate(entry.startedOn) });
  const until =
    !stopped &&
    entry.endsOn &&
    t(entry.endsOn < todayInSaoPaulo() ? 'medications.ended' : 'medications.until', {
      date: formatDate(entry.endsOn),
    });
  return (
    <ClinicalRow
      icon={<LuPill />}
      tone={stopped ? 'neutral' : 'info'}
      title={[entry.name, entry.dose].filter(Boolean).join(' · ')}
      details={
        entry.instructions || when || until ? [entry.instructions, when, until] : [t('medications.noDetails')]
      }
      actions={actions}
      actionsLabel={t('actions.label', { name: entry.name })}
      chips={
        stopped || entry.confirmedBy === null ? (
          <>
            {stopped && <StatusChip tone="neutral">{t('medicationStatus.stopped')}</StatusChip>}
            <ReportedChip reported={entry.confirmedBy === null} />
          </>
        ) : null
      }
    />
  );
}

export function ProblemRow({ entry, actions }: RowProps<Problem>) {
  const { t } = useTranslation('clinicalLists');
  const hypothesis = entry.verification === 'hypothesis';
  const resolved = entry.clinicalStatus === 'resolved';
  return (
    <ClinicalRow
      icon={<LuActivity />}
      tone={resolved ? 'neutral' : hypothesis ? 'accent' : 'success'}
      dashed={hypothesis}
      title={entry.icd.name}
      titleClassName={cx(hypothesis && 'italic')}
      details={[
        t('problems.code', { code: entry.icd.code }),
        resolved && entry.resolvedOn
          ? t('problems.resolvedOn', { date: formatDate(entry.resolvedOn) })
          : entry.onsetOn && t('problems.since', { date: formatDate(entry.onsetOn) }),
      ]}
      actions={actions}
      actionsLabel={t('actions.label', { name: entry.icd.name })}
      chips={
        hypothesis || resolved ? (
          <StatusChip tone={resolved ? 'neutral' : 'accent'}>
            {resolved ? t('problemStatus.resolved') : t('verification.hypothesis')}
          </StatusChip>
        ) : null
      }
    />
  );
}
