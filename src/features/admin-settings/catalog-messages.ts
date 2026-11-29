import { i18n } from '@lib/i18n';
import { liveLabels } from '@lib/live-labels';

export const catalogMessages = liveLabels({}, ['NOT_FOUND'] as const, (code) =>
  i18n.t(`adminSettings:messages.catalog.${code}`),
);

export const integrationMessages = liveLabels({}, ['NOT_FOUND', 'NAME_TAKEN'] as const, (code) =>
  i18n.t(`adminSettings:messages.integration.${code}`),
);

export const announcementMessages = liveLabels({}, ['NOT_FOUND'] as const, (code) =>
  i18n.t(`adminSettings:messages.announcement.${code}`),
);

export const glossaryMessages = liveLabels(
  {},
  ['NOT_FOUND', 'TERM_TAKEN', 'BUILT_IN_OVERRIDDEN', 'UNKNOWN_BUILT_IN', 'GLOSSARY_LIMIT_REACHED'] as const,
  (code) => i18n.t(`adminSettings:messages.glossary.${code}`),
);

export const closureMessages = liveLabels(
  {},
  [
    'NOT_FOUND',
    'PAST_DATE',
    'DATE_TOO_FAR',
    'UNIT_NOT_FOUND',
    'CLOSURE_STARTED',
    'NOT_A_HOLIDAY',
    'YEAR_OUT_OF_RANGE',
  ] as const,
  (code) => i18n.t(`closures:messages.${code}`),
);
