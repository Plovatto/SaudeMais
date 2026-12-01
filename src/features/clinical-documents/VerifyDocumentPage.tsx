import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import {
  LuBadgeCheck,
  LuCalendar,
  LuFileText,
  LuHash,
  LuHourglass,
  LuIdCard,
  LuSearch,
  LuShieldAlert,
  LuShieldQuestion,
  LuShieldX,
  LuStethoscope,
} from 'react-icons/lu';
import { z } from 'zod';
import { PageHeader } from '@components/layout/PageHeader';
import { Button, Card, IconSlot, InfoList, Input, QueryError, Skeleton, Swap, stagger } from '@components/ui';
import { softTones } from '@components/ui/styles';
import { useSearchParam } from '@hooks/useSearchParam';
import { ApiError } from '@lib/api/api-error';
import { cx } from '@lib/cx';
import { formatCivilDate, middayOf } from '@lib/date';
import { i18n } from '@lib/i18n';
import { queryKeys } from '@lib/query-keys';
import { documentsApi, type DocumentVerification } from '@components/clinical-documents/documents-api';
import { SignatureVerdict } from './SignatureVerdict';

export const CODE_PARAM = 'codigo';

const CODE_PATTERN = /^DOC-[0-9A-HJKMNP-TV-Z]{6}$/;

const normalize = (value: string) => value.trim().toUpperCase();

const codeSchema = z.object({
  code: z
    .string()
    .transform(normalize)
    .refine((value) => CODE_PATTERN.test(value), { error: () => i18n.t('documents:verify.invalidCode') }),
});

type CodeValues = z.input<typeof codeSchema>;

const OUTCOMES = {
  valid: { icon: <LuBadgeCheck />, tone: softTones.success, title: 'verify.valid', text: 'verify.validText' },
  revoked: {
    icon: <LuShieldX />,
    tone: softTones.danger,
    title: 'verify.revoked',
    text: 'verify.revokedText',
  },
  tampered: {
    icon: <LuShieldAlert />,
    tone: softTones.danger,
    title: 'verify.tampered',
    text: 'verify.tamperedText',
  },
  awaiting: {
    icon: <LuHourglass />,
    tone: softTones.warning,
    title: 'verify.awaiting',
    text: 'verify.awaitingText',
  },
  notFound: {
    icon: <LuShieldQuestion />,
    tone: softTones.neutral,
    title: 'verify.notFound',
    text: 'verify.notFoundText',
  },
} as const;

type Outcome = keyof typeof OUTCOMES;

const SIGNATURE_OUTCOMES: Partial<Record<DocumentVerification['signature']['status'], Outcome>> = {
  invalid: 'tampered',
  pending: 'awaiting',
};

function outcomeOf(verification: DocumentVerification): Outcome {
  if (verification.status === 'revoked') return 'revoked';
  return SIGNATURE_OUTCOMES[verification.signature.status] ?? 'valid';
}

function ResultCard({
  outcome,
  verification,
}: {
  outcome: Outcome;
  verification: DocumentVerification | null;
}) {
  const { t } = useTranslation('documents');
  const { icon, tone, title, text } = OUTCOMES[outcome];
  const doctor = verification?.doctor;

  return (
    <Card className="motion-safe:animate-rise flex flex-col gap-5">
      <div className="flex items-center gap-4">
        <IconSlot
          className={cx(
            tone,
            'motion-safe:animate-pop size-12 shrink-0 justify-center rounded-full text-2xl',
          )}
        >
          {icon}
        </IconSlot>
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 className={cx('text-text text-lg font-semibold tracking-[-0.01em]', stagger(1))}>{t(title)}</h2>
          <p className={cx('text-text-secondary text-sm', stagger(2))}>{t(text)}</p>
        </div>
      </div>
      {verification && doctor && (
        <InfoList
          className={stagger(3)}
          items={[
            {
              key: 'kind',
              icon: <LuFileText />,
              label: t('verify.kind'),
              boxed: false,
              value: t(`kinds.${verification.kind}`),
            },
            {
              key: 'issued',
              icon: <LuCalendar />,
              label: t('verify.issuedOn'),
              boxed: false,
              value: formatCivilDate(middayOf(verification.issuedOn)),
            },
            {
              key: 'doctor',
              icon: <LuStethoscope />,
              label: t('verify.doctor'),
              boxed: false,
              value: doctor.fullName,
              hint: `${doctor.council} ${doctor.registryNumber}/${doctor.registryUf}`,
            },
            ...(verification.patientCpf
              ? [
                  {
                    key: 'cpf',
                    icon: <LuIdCard />,
                    label: t('verify.patientCpf'),
                    boxed: false,
                    value: verification.patientCpf,
                    hint: t('verify.patientCpfHint'),
                  },
                ]
              : []),
          ]}
        />
      )}
      {verification && <SignatureVerdict className={stagger(4)} signature={verification.signature} />}
    </Card>
  );
}

export function VerifyDocumentPage() {
  const { t } = useTranslation('documents');
  const [param, setParam] = useSearchParam(CODE_PARAM);
  const code = normalize(param);
  const valid = CODE_PATTERN.test(code);
  const verification = useQuery({
    queryKey: queryKeys.documents.verify(code),
    queryFn: ({ signal }) => documentsApi.verify(code, signal),
    enabled: valid,
    retry: false,
  });
  const { register, handleSubmit, formState } = useForm<CodeValues, unknown, z.output<typeof codeSchema>>({
    resolver: zodResolver(codeSchema),
    defaultValues: { code },
  });
  const submit = handleSubmit((values) => {
    if (values.code === code) void verification.refetch();
    else setParam(values.code, { replace: true });
  });
  const notFound = verification.error instanceof ApiError && verification.error.code === 'NOT_FOUND';
  const data = verification.data ?? null;
  const state = !valid
    ? 'idle'
    : data
      ? outcomeOf(data)
      : notFound
        ? 'notFound'
        : verification.isError
          ? 'error'
          : 'loading';

  return (
    <>
      <PageHeader title={t('verify.title')} />
      <div className="flex flex-col gap-4">
        <Card className="flex flex-col gap-4">
          <p className="text-text-secondary text-sm">{t('verify.intro')}</p>
          <form
            noValidate
            onSubmit={(event) => void submit(event)}
            className="flex flex-col gap-3 sm:flex-row sm:items-start"
          >
            <Input
              label={t('verify.code')}
              placeholder={t('verify.codePlaceholder')}
              hint={t('verify.codeHint')}
              icon={<LuHash />}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              maxLength={12}
              className="tabular-nums [&_input:not(:placeholder-shown)]:uppercase"
              error={formState.errors.code?.message}
              {...register('code')}
            />
            <Button
              type="submit"
              icon={<LuSearch />}
              loading={valid && verification.isFetching}
              loadingLabel={t('verify.checking')}
              className="sm:mt-6"
            >
              {t('verify.submit')}
            </Button>
          </form>
        </Card>
        <div aria-live="polite" aria-busy={state === 'loading'}>
          <Swap state={`${state}:${code}`}>
            {state === 'loading' && <Skeleton className="rounded-card h-40" />}
            {state !== 'idle' && state !== 'loading' && state !== 'error' && (
              <ResultCard outcome={state} verification={data} />
            )}
            {state === 'error' && (
              <QueryError error={verification.error} onRetry={() => void verification.refetch()} />
            )}
          </Swap>
        </div>
        <p className="text-text-muted text-xs">{t('verify.privacy')}</p>
        <p className="text-text-muted text-xs">{t('verify.signature')}</p>
      </div>
    </>
  );
}
