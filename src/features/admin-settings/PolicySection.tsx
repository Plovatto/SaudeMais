import { useEffect, useRef } from 'react';
import { FormDropdown } from '@components/forms/FormFields';
import {
  FormAlert,
  QueryError,
  Reveal,
  SettingRow,
  Skeleton,
  Swap,
  type DropdownOption,
} from '@components/ui';
import { plural } from '@lib/plural';
import { catalogMessages } from './catalog-messages';
import type { PolicyValues } from './settings-schemas';
import { SettingsCard } from './SettingsCard';
import { POLICY_CARD_ID, POLICY_FORM_ID, type PolicySettings } from './usePolicySettings';

interface PolicyRow {
  name: keyof PolicyValues;
  title: string;
  description: string;
  label: (value: number) => string;
  presets: readonly (readonly [value: number, hint?: string])[];
}

const hoursBefore = (hours: number) =>
  hours === 0 ? 'Sem prazo' : `${plural(hours, 'hora', 'horas')} antes`;

const leadTime = (minutes: number) => {
  if (minutes === 0) return 'Sem antecedência';
  if (minutes % 60 !== 0) return plural(minutes, 'minuto', 'minutos');
  return plural(minutes / 60, 'hora', 'horas');
};

const hoursAfter = (hours: number) => {
  if (hours % 168 === 0) return `${plural(hours / 168, 'semana', 'semanas')} depois`;
  if (hours % 24 === 0) return `${plural(hours / 24, 'dia', 'dias')} depois`;
  return `${plural(hours, 'hora', 'horas')} depois`;
};

const keptFor = (days: number) =>
  days % 365 === 0 ? plural(days / 365, 'ano', 'anos') : plural(days, 'dia', 'dias');

const activeLimit = (one: string, many: string) => ({
  label: (count: number) => plural(count, one, many),
  presets: [[1], [2], [3], [5, 'Recomendado'], [10], [20], [50, 'Máximo']] as const,
});

const BOOKING_ROWS: readonly PolicyRow[] = [
  {
    name: 'minLeadMinutes',
    title: 'Antecedência mínima',
    description: 'Quanto tempo antes o paciente precisa agendar.',
    label: leadTime,
    presets: [
      [0, 'Até o último horário livre'],
      [30, 'Meia hora antes'],
      [60, 'Uma hora antes'],
      [120, 'Para encaixes do mesmo dia'],
      [720, 'Meio dia antes'],
      [1440, 'Um dia antes'],
      [2880, 'Dois dias antes'],
    ],
  },
  {
    name: 'bookingHorizonDays',
    title: 'Agenda aberta',
    description: 'Até quantos dias à frente o paciente consegue agendar.',
    label: (days) => plural(days, 'dia', 'dias'),
    presets: [
      [30, 'Um mês'],
      [60, 'Dois meses'],
      [90, 'Três meses'],
      [180, 'Seis meses'],
      [365, 'Um ano'],
    ],
  },
  {
    name: 'appointmentLateWindowHours',
    title: 'Prazo para cancelar consultas',
    description:
      'Depois disso, o cancelamento fica registrado como tardio e a consulta não pode ser reagendada.',
    label: hoursBefore,
    presets: [
      [0, 'Até o horário marcado'],
      [12, 'Mais flexível'],
      [24, 'Recomendado'],
      [48, 'Mais rígido'],
    ],
  },
  {
    name: 'examLateWindowHours',
    title: 'Prazo para cancelar exames',
    description:
      'Depois disso, o cancelamento fica registrado como tardio e o exame não pode ser reagendado.',
    label: hoursBefore,
    presets: [[0, 'Até o horário marcado'], [2, 'Recomendado'], [12], [24], [48, 'Mais rígido']],
  },
  {
    name: 'maxReschedules',
    title: 'Reagendamentos',
    description: 'Quantas vezes o paciente pode trocar o horário de um mesmo agendamento.',
    label: (times) => (times === 0 ? 'Não permitir' : plural(times, 'vez', 'vezes')),
    presets: [[0, 'Só cancelando e agendando de novo'], [1], [2], [3], [5]],
  },
  {
    name: 'maxActiveBookings',
    title: 'Agendamentos ativos por paciente',
    description: 'Quantas consultas e exames futuros, somados, cada paciente pode ter ao mesmo tempo.',
    ...activeLimit('agendamento', 'agendamentos'),
  },
  {
    name: 'maxActiveAppointments',
    title: 'Consultas ativas por paciente',
    description: 'Quantas consultas futuras cada paciente pode ter ao mesmo tempo.',
    ...activeLimit('consulta', 'consultas'),
  },
  {
    name: 'maxActiveExams',
    title: 'Exames ativos por paciente',
    description: 'Quantos exames futuros cada paciente pode ter ao mesmo tempo.',
    ...activeLimit('exame', 'exames'),
  },
];

const ROUTINE_ROWS: readonly PolicyRow[] = [
  {
    name: 'reminderLeadHours',
    title: 'Lembrete por e-mail',
    description: 'Quanto tempo antes do horário o paciente recebe o lembrete de um agendamento confirmado.',
    label: hoursBefore,
    presets: [[1], [2], [6], [12], [24, 'Recomendado'], [48], [72], [168, 'Uma semana antes']],
  },
  {
    name: 'autoCompleteAfterHours',
    title: 'Conclusão automática',
    description:
      'Quanto tempo depois do início uma consulta confirmada sem registro do médico passa a concluída.',
    label: hoursAfter,
    presets: [[24], [48], [72, 'Recomendado'], [168], [336], [720, 'Máximo']],
  },
];

const RETENTION_ROWS: readonly PolicyRow[] = [
  {
    name: 'notificationRetentionDays',
    title: 'Notificações',
    description: 'Por quanto tempo as notificações ficam guardadas antes da limpeza automática.',
    label: keptFor,
    presets: [[7, 'Mínimo'], [30], [90, 'Recomendado'], [180], [365], [730, 'Máximo']],
  },
  {
    name: 'auditRetentionDays',
    title: 'Registros de auditoria',
    description: 'Por quanto tempo o histórico de ações administrativas fica guardado.',
    label: keptFor,
    presets: [[30, 'Mínimo'], [90], [180, 'Recomendado'], [365], [730], [1825, 'Máximo']],
  },
];

const GROUPS = [
  { id: POLICY_CARD_ID, title: 'Agendamento', rows: BOOKING_ROWS },
  { id: 'rotinas', title: 'Lembretes e rotinas', rows: ROUTINE_ROWS },
  { id: 'retencao', title: 'Retenção de dados', rows: RETENTION_ROWS },
] as const;

function optionsOf({ label, presets }: PolicyRow, current: number): DropdownOption[] {
  const values = presets.some(([value]) => value === current) ? presets : [...presets, [current] as const];
  return [...values]
    .sort(([a], [b]) => a - b)
    .map(([value, hint]) => ({ value: String(value), label: label(value), hint }));
}

export function PolicySection({ policy: { query, form } }: { policy: PolicySettings }) {
  const alertRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (form.alert) alertRef.current?.scrollIntoView({ block: 'center' });
  }, [form.alert, form.formState.submitCount]);
  const saved = query.data;
  const content = !saved ? (
    <SettingsCard id={POLICY_CARD_ID} title="Agendamento" flush={false}>
      {query.isPending && <Skeleton className="h-80" />}
      {query.isError && (
        <QueryError error={query.error} messages={catalogMessages} onRetry={() => void query.refetch()} />
      )}
    </SettingsCard>
  ) : (
    <form
      id={POLICY_FORM_ID}
      aria-label="Regras da clínica"
      noValidate
      onSubmit={(event) => void form.onSubmit(event)}
      className="flex flex-col gap-4 lg:gap-5"
    >
      {GROUPS.map((group, index) => (
        <SettingsCard key={group.id} id={group.id} title={group.title} flush={false}>
          <div className="-mt-1 -mb-1.5 flex flex-col">
            {group.rows.map((row) => (
              <SettingRow
                key={row.name}
                className="border-border flex-wrap gap-x-4 gap-y-2.5 py-3.5 not-first:border-t lg:flex-nowrap"
                title={row.title}
                meta={row.description}
                trailing={
                  <div className="w-full shrink-0 lg:w-[210px]">
                    <FormDropdown
                      control={form.control}
                      name={row.name}
                      numeric
                      label={row.title}
                      labelHidden
                      placeholder={row.title}
                      disabled={form.formState.isSubmitting}
                      options={optionsOf(row, saved[row.name])}
                    />
                  </div>
                }
              />
            ))}
            <Reveal value={index === GROUPS.length - 1 && form.alert}>
              {(message) => (
                <div ref={alertRef} className="pt-1 pb-4">
                  <FormAlert>{message}</FormAlert>
                </div>
              )}
            </Reveal>
          </div>
        </SettingsCard>
      ))}
    </form>
  );

  return <Swap state={saved ? 'ready' : query.isPending ? 'loading' : 'error'}>{content}</Swap>;
}
