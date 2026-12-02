import { useTranslation } from 'react-i18next';
import type { ExamResult } from '@lib/api/models';
import { dataTable } from '@components/ui/styles';
import { cx } from '@lib/cx';
import { FlagChip } from './FlagChip';
import { ResultImages } from './ResultImages';
import { formatResultValue } from './result-flags';

export type Version = ExamResult['current'];

export type ResultItem = NonNullable<Version['items']>[number];

export type HeadingLevel = 2 | 3 | 4 | 5;

const paragraphs = (report: string) =>
  report
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

const cell = cx(dataTable.cell, 'align-top');

const wideOnly = 'hidden lg:table-cell print:table-cell';

const columns: readonly { key: 'exam' | 'result' | 'reference' | 'indicator'; className?: string }[] = [
  { key: 'exam' },
  { key: 'result' },
  { key: 'reference', className: wideOnly },
  { key: 'indicator' },
];

export function ReportText({ report }: { report: string }) {
  return (
    <div className="text-text flex flex-col gap-3 text-sm leading-relaxed">
      {paragraphs(report).map((paragraph, index) => (
        <p key={index} className="break-words whitespace-pre-line">
          {paragraph}
        </p>
      ))}
    </div>
  );
}

export function ResultVersion({
  version: { items, report, images },
  label,
  headingLevel,
}: {
  version: Version;
  label: string;
  headingLevel: HeadingLevel;
}) {
  const { t } = useTranslation('results');
  if (!items) {
    if (paragraphs(report ?? '').length === 0) return null;
    const Heading = `h${headingLevel}` as const;
    return (
      <section className="flex flex-col gap-2">
        <Heading className="text-text text-sm font-semibold">{t('report')}</Heading>
        <ReportText report={report ?? ''} />
        <ResultImages images={images} />
      </section>
    );
  }
  return (
    <div
      role="region"
      aria-label={label}
      tabIndex={0}
      className={cx(dataTable.scroll, 'rounded-field min-w-0')}
    >
      <table className={cx(dataTable.table, 'text-sm')}>
        <caption className="text-text px-2.5 pb-2 text-start text-sm font-semibold lg:px-3">{label}</caption>
        <thead>
          <tr>
            {columns.map(({ key, className }) => (
              <th key={key} scope="col" className={cx(cell, dataTable.head, 'text-start', className)}>
                {t(`columns.${key}`)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {items.map((item, index) => (
            <tr key={`${index}-${item.name}`} className={dataTable.row}>
              <th scope="row" className={cx(cell, dataTable.body, 'text-start font-medium')}>
                {item.name}
              </th>
              <td className={cx(cell, dataTable.body)}>
                <span className="font-semibold tabular-nums">{formatResultValue(item.value)}</span>
                {item.unit && <span className="text-text-secondary"> {item.unit}</span>}
                {item.referenceRange && (
                  <span className="text-text-secondary block text-xs lg:hidden print:hidden">
                    {t('referenceInline', { range: item.referenceRange })}
                  </span>
                )}
              </td>
              <td className={cx(cell, dataTable.body, wideOnly, 'text-text-secondary tabular-nums')}>
                {item.referenceRange ?? '—'}
              </td>
              <td className={cx(cell, dataTable.body)}>
                <FlagChip flag={item.flag} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
