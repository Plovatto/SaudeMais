import type { IconType } from 'react-icons';
import { LuShieldCheck, LuStethoscope, LuUser } from 'react-icons/lu';
import type { Role } from '@constants/areas';

export const ROLE_META: Record<Role, { label: string; icon: IconType }> = {
  doctor: { label: 'Médico', icon: LuStethoscope },
  admin: { label: 'Administrador', icon: LuShieldCheck },
  patient: { label: 'Paciente', icon: LuUser },
};
