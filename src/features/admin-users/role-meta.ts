import type { IconType } from 'react-icons';
import { LuShieldCheck, LuStethoscope, LuUser } from 'react-icons/lu';
import type { Role } from '@constants/areas';
import { i18n } from '@lib/i18n';
import { liveLabels } from '@lib/live-labels';

const roleMeta = (role: Role, icon: IconType) =>
  liveLabels({ icon }, ['label'], () => i18n.t(`nav:roles.${role}.label`));

export const ROLE_META: Record<Role, { label: string; icon: IconType }> = {
  doctor: roleMeta('doctor', LuStethoscope),
  admin: roleMeta('admin', LuShieldCheck),
  patient: roleMeta('patient', LuUser),
};
