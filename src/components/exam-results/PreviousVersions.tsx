import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { LuChevronDown } from 'react-icons/lu';
import { detailsReveal, IconSlot } from '@components/ui';
import { cx } from '@lib/cx';
import { formatDateTime } from '@lib/date';
import { ResultVersion, type HeadingLevel, type Version } from './ResultVersion';

interface LevelProps {
  headingLevel: HeadingLevel;
}

function PreviousVersion({ version, headingLevel }: LevelProps & { version: Version }) {
  const { t } = useTranslation('results');
  const titleId = useId();
  const Heading = `h${headingLevel}` as const;
  return (
    <section aria-labelledby={titleId} className="border-border flex flex-col gap-3 border-t pt-4">
      <div className="flex flex-col gap-0.5">
        <Heading id={titleId} className="text-text text-sm font-semibold">
          {t('version', { version: version.version })}
        </Heading>
        <p className="text-text-secondary text-xs">
          {t(version.status === 'amended' ? 'view.versionAmended' : 'view.versionIssued', {
            date: formatDateTime(version.issuedAt),
          })}
        </p>
      </div>
      <ResultVersion
        version={version}
        label={t('versionItems', { version: version.version })}
        headingLevel={(headingLevel + 1) as HeadingLevel}
      />
    </section>
  );
}

export function PreviousVersions({ versions, headingLevel }: LevelProps & { versions: Version[] }) {
  const { t } = useTranslation('results');
  return (
    <details className={cx('group border-border rounded-tile border', detailsReveal)}>
      <summary className="rounded-tile text-text flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 px-4 text-sm font-semibold [&::-webkit-details-marker]:hidden">
        {t('view.previousTitle', { total: versions.length })}
        <IconSlot className="text-text-secondary text-lg transition-transform duration-(--duration-base) ease-in-out group-open:rotate-180">
          <LuChevronDown />
        </IconSlot>
      </summary>
      <div className="flex flex-col gap-4 px-4 pb-4">
        {versions.map((version) => (
          <PreviousVersion key={version.version} version={version} headingLevel={headingLevel} />
        ))}
      </div>
    </details>
  );
}
