import { useTranslation } from 'react-i18next';
import type { Role } from '@constants/areas';
import type { WelcomeKey } from './AssistantWelcome';

const STARTERS: Record<Role, WelcomeKey[]> = {
  patient: ['welcome.start.patient.next', 'welcome.start.patient.book', 'welcome.start.patient.results'],
  doctor: ['welcome.start.doctor.today', 'welcome.start.doctor.pending', 'welcome.start.doctor.timeOff'],
  admin: ['welcome.start.admin.users', 'welcome.start.admin.settings', 'welcome.start.admin.reports'],
};

export function useStarters(role: Role, suggestions: readonly string[]): readonly string[] {
  const { t } = useTranslation('assistant');
  return suggestions.length > 0 ? suggestions : STARTERS[role].map((key) => t(key));
}
