import { i18n } from '@lib/i18n';
import { liveLabels } from '@lib/live-labels';

export const VISIT_TYPES = ['first_visit', 'routine', 'follow_up', 'exam_review'] as const;

type VisitType = (typeof VISIT_TYPES)[number];

export const visitTypeLabels: Readonly<Record<VisitType, string>> = liveLabels({}, VISIT_TYPES, (type) =>
  i18n.t(`visitTypes:labels.${type}`),
);

export const visitTypeHints: Readonly<Record<VisitType, string>> = liveLabels({}, VISIT_TYPES, (type) =>
  i18n.t(`visitTypes:hints.${type}`),
);
