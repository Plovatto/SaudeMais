import { useMutation } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LuDownload } from 'react-icons/lu';
import { Button, Reveal, SectionCard, SettingRow, useToast } from '@components/ui';
import { tile } from '@components/ui/styles';
import { useLeaveSignal } from '@hooks/useLeaveSignal';
import { todayInSaoPaulo } from '@lib/date';
import { errorMessage } from '@lib/messages/errors';
import { saveFile } from '@lib/save-file';
import { downloadPersonalData } from './profile-api';

const DONE_MS = 2400;

export function DataExportSection() {
  const { t } = useTranslation('privacy');
  const { show } = useToast();
  const leaving = useLeaveSignal();
  const [done, setDone] = useState(false);
  const download = useMutation({
    mutationFn: () => downloadPersonalData(leaving.current.signal),
    onSuccess: (file) => {
      saveFile(file, t('export.fileName', { date: todayInSaoPaulo() }));
      setDone(true);
    },
    onError: (error) => {
      if (!leaving.current.signal.aborted) show({ tone: 'danger', message: errorMessage(error) });
    },
  });

  useEffect(() => {
    if (!done) return;
    const timer = setTimeout(() => setDone(false), DONE_MS);
    return () => clearTimeout(timer);
  }, [done]);

  return (
    <SectionCard title={t('export.title')} description={t('export.description')}>
      <div className="flex flex-col gap-3">
        <SettingRow
          className="gap-4 pt-1"
          leading={
            <span aria-hidden className={tile}>
              <LuDownload />
            </span>
          }
          title={t('export.row')}
          meta={`${t('export.meta')} ${t('export.limit')}`}
          trailing={
            <Button
              variant={done ? 'success-outline' : 'secondary'}
              size="sm"
              swap
              loading={download.isPending}
              done={done}
              loadingLabel={t('export.preparingLabel')}
              aria-label={t('export.actionLabel')}
              className="min-w-28"
              onClick={() => download.mutate()}
            >
              {t('export.action')}
            </Button>
          }
        />
        <Reveal value={download.isPending || null} className="[--reveal-gap:--spacing(1)]">
          {() => (
            <div aria-hidden className="bg-surface-strong h-1 overflow-hidden rounded-full">
              <div className="bg-role-strong motion-safe:animate-progress-bar h-full origin-left motion-reduce:opacity-60" />
            </div>
          )}
        </Reveal>
        <p role="status" className="sr-only">
          {download.isPending ? t('export.preparingLabel') : done ? t('export.announced') : ''}
        </p>
      </div>
    </SectionCard>
  );
}
