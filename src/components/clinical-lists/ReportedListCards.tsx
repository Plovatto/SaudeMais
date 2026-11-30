import { useMutation, type QueryKey } from '@tanstack/react-query';
import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { LuShieldCheck, LuShieldQuestion } from 'react-icons/lu';
import { Button, CardAddButton, Reveal, useToast } from '@components/ui';
import { useRefreshQueries } from '@hooks/useRefreshQueries';
import { errorMessage } from '@lib/messages/errors';
import { AllergyForm } from './AllergyForm';
import { ClinicalListCard } from './ClinicalListCard';
import { AllergyRow, MedicationRow } from './ClinicalRows';
import { allergyBody, medicationBody, medicationChanges } from './clinical-schemas';
import type { Allergy, AllergyState, AllergyStatus, Medication, ReportedListsApi } from './clinical-types';
import { MedicationForm } from './MedicationForm';
import { useEntryActions } from './useEntryActions';

export type Audience = 'doctor' | 'patient';

interface ReportedCardProps<T> {
  audience: Audience;
  items: readonly T[];
  api: ReportedListsApi;
  invalidate: readonly QueryKey[];
  confirm?: ((id: string) => Promise<unknown>) | undefined;
  className?: string | undefined;
  bare?: boolean;
}

const unconfirmed = (entry: { confirmedBy: unknown }) => entry.confirmedBy === null;

const editableBy = (audience: Audience) => (entry: { source: string; confirmedBy: unknown }) =>
  audience === 'doctor' || (entry.source === 'patient' && unconfirmed(entry));

function AllergyStatePrompt({
  audience,
  state,
  api,
  invalidate,
}: {
  audience: Audience;
  state: AllergyState;
  api: ReportedListsApi;
  invalidate: readonly QueryKey[];
}) {
  const { t } = useTranslation('clinicalLists');
  const { show } = useToast();
  const refresh = useRefreshQueries(invalidate);
  const mutation = useMutation({
    mutationFn: (status: AllergyStatus) => api.setAllergyStatus(status),
    onSuccess: async (_result, status) => {
      await refresh();
      show({ message: t(`allergyState.saved.${status}`), tone: 'success' });
    },
    onError: (error) => show({ message: errorMessage(error, {}), tone: 'danger' }),
  });
  const denied = state === 'no_known_allergies';
  const next: AllergyStatus = denied ? 'unknown' : 'no_known_allergies';
  return (
    <div className="flex flex-col items-start gap-3 px-4 py-4 sm:flex-row sm:items-center lg:px-5">
      <span
        aria-hidden
        className={
          denied
            ? 'bg-success-soft text-success-text grid size-10 shrink-0 place-items-center rounded-full'
            : 'bg-warning-soft text-warning-text grid size-10 shrink-0 place-items-center rounded-full'
        }
      >
        {denied ? <LuShieldCheck className="size-5" /> : <LuShieldQuestion className="size-5" />}
      </span>
      <p className="text-text-secondary min-w-0 flex-1 text-sm" aria-live="polite">
        {t(`allergyState.prompt.${audience}.${state === 'no_known_allergies' ? 'denied' : 'unknown'}`)}
      </p>
      <Button
        variant={denied ? 'ghost' : 'secondary'}
        size="sm"
        loading={mutation.isPending}
        onClick={() => mutation.mutate(next)}
      >
        {t(`allergyState.action.${audience}.${denied ? 'undo' : 'deny'}`)}
      </Button>
    </div>
  );
}

export function AllergiesCard({
  audience,
  items,
  state,
  api,
  invalidate,
  confirm,
  className,
  bare = false,
}: ReportedCardProps<Allergy> & { state: AllergyState }) {
  const { t } = useTranslation('clinicalLists');
  const cardRef = useRef<HTMLElement>(null);
  const refresh = useRefreshQueries(invalidate);
  const actions = useEntryActions<Allergy>({
    list: 'allergies',
    cardRef,
    invalidate,
    nameOf: (entry) => entry.substance,
    canEdit: editableBy(audience),
    remove: api.removeAllergy,
    confirm,
    needsConfirmation: unconfirmed,
  });
  return (
    <ClinicalListCard
      ref={cardRef}
      className={className}
      bare={bare}
      title={t('allergies.title')}
      description={t(`allergies.description.${audience}`)}
      action={
        <CardAddButton label={t(`allergies.add.${audience}`)} compact onClick={actions.editor.create} />
      }
      items={items}
      keyOf={(entry) => entry.id}
      renderItem={(entry) => <AllergyRow entry={entry} actions={actions.actionsOf(entry)} />}
      empty=""
      pagesLabel={t('allergies.pages')}
      after={
        <Reveal value={items.length === 0 ? state : null}>
          {(shown) => (
            <AllergyStatePrompt audience={audience} state={shown} api={api} invalidate={invalidate} />
          )}
        </Reveal>
      }
    >
      {actions.editor.panel(
        (entry) => t(entry ? 'allergies.edit' : `allergies.add.${audience}`),
        (entry, close) => (
          <AllergyForm
            entry={entry}
            onClose={close}
            onSave={async (values) => {
              await (entry ? api.updateAllergy(entry.id, values) : api.addAllergy(allergyBody(values)));
              await refresh();
            }}
          />
        ),
      )}
      {actions.removal}
    </ClinicalListCard>
  );
}

export function MedicationsCard({
  audience,
  items,
  api,
  invalidate,
  confirm,
  className,
}: ReportedCardProps<Medication>) {
  const { t } = useTranslation('clinicalLists');
  const cardRef = useRef<HTMLElement>(null);
  const refresh = useRefreshQueries(invalidate);
  const actions = useEntryActions<Medication>({
    list: 'medications',
    cardRef,
    invalidate,
    nameOf: (entry) => entry.name,
    canEdit: editableBy(audience),
    remove: api.removeMedication,
    confirm,
    needsConfirmation: unconfirmed,
  });
  return (
    <ClinicalListCard
      ref={cardRef}
      className={className}
      title={t('medications.title')}
      description={t(`medications.description.${audience}`)}
      action={
        <CardAddButton label={t(`medications.add.${audience}`)} compact onClick={actions.editor.create} />
      }
      items={items}
      keyOf={(entry) => entry.id}
      renderItem={(entry) => <MedicationRow entry={entry} actions={actions.actionsOf(entry)} />}
      empty={t('medications.empty')}
      pagesLabel={t('medications.pages')}
    >
      {actions.editor.panel(
        (entry) => t(entry ? 'medications.edit' : `medications.add.${audience}`),
        (entry, close) => (
          <MedicationForm
            entry={entry}
            onClose={close}
            onSave={async (values) => {
              await (entry
                ? api.updateMedication(entry.id, medicationChanges(values))
                : api.addMedication(medicationBody(values)));
              await refresh();
            }}
          />
        ),
      )}
      {actions.removal}
    </ClinicalListCard>
  );
}
