import { z } from 'zod';
import type { Role } from '@constants/areas';
import { UFS } from '@constants/ufs';
import { i18n } from '@lib/i18n';
import {
  cpfField,
  emailField,
  fullNameField,
  personalDataBody,
  personalDataSchema,
  personalDataValues,
  phoneField,
} from '@lib/validation/account-fields';
import { choice } from '@lib/validation/text';
import type { AdminUserDetail, CreateUserInput } from './users-api';

const ufs: readonly string[] = UFS;

const RQE = /^([1-9][0-9]{0,5})?$/;

export const doctorSpecialtySchema = z.object({
  specialtyId: z.string().min(1),
  rqe: z
    .string()
    .trim()
    .regex(RQE, { error: () => i18n.t('adminUsers:validation.rqe') }),
});

export type DoctorSpecialtyValue = z.infer<typeof doctorSpecialtySchema>;

export const doctorProfileSchema = z.object({
  specialties: z
    .array(doctorSpecialtySchema)
    .min(1, { error: () => i18n.t('adminUsers:validation.specialty') }),
  registryNumber: z
    .string()
    .trim()
    .regex(/^[1-9][0-9]{0,9}$/, { error: () => i18n.t('adminUsers:validation.registryNumber') }),
  registryUf: z
    .string()
    .refine((value) => ufs.includes(value), { error: () => i18n.t('adminUsers:validation.registryUf') }),
  unitId: choice(() => i18n.t('adminUsers:validation.unit')),
});

export type DoctorProfileValues = z.infer<typeof doctorProfileSchema>;

export const DOCTOR_FIELDS = [
  'specialties',
  'registryNumber',
  'registryUf',
  'unitId',
] as const satisfies readonly (keyof DoctorProfileValues)[];

export const USER_ROLES = ['patient', 'doctor', 'admin'] as const satisfies readonly Role[];

const draftProfile = z.object({
  specialties: z.array(z.object({ specialtyId: z.string(), rqe: z.string() })),
  registryNumber: z.string(),
  registryUf: z.string(),
  unitId: z.string(),
});

export const createUserSchema = z
  .object({
    fullName: fullNameField,
    email: emailField,
    phone: phoneField,
    role: z.enum(USER_ROLES),
    doctorProfile: draftProfile,
  })
  .superRefine(({ role, doctorProfile }, context) => {
    if (role !== 'doctor') return;
    for (const issue of doctorProfileSchema.safeParse(doctorProfile).error?.issues ?? [])
      context.addIssue({ code: 'custom', message: issue.message, path: ['doctorProfile', ...issue.path] });
  });

export type CreateUserValues = z.infer<typeof createUserSchema>;

export const emptyCreateUser: CreateUserValues = {
  fullName: '',
  email: '',
  phone: '',
  role: 'patient',
  doctorProfile: { specialties: [], registryNumber: '', registryUf: '', unitId: '' },
};

export const specialtyValues = (
  specialties: readonly { id: string; rqe: string | null }[],
): DoctorSpecialtyValue[] => specialties.map(({ id, rqe }) => ({ specialtyId: id, rqe: rqe ?? '' }));

export const specialtiesBody = (specialties: DoctorSpecialtyValue[]) =>
  specialties.map(({ specialtyId, rqe }) => ({ specialtyId, rqe: rqe.trim() || null }));

export const doctorProfileBody = ({ specialties, registryNumber, ...profile }: DoctorProfileValues) => ({
  ...profile,
  specialties: specialtiesBody(specialties),
  registryNumber: registryNumber.trim(),
});

export const createUserBody = ({
  fullName,
  email,
  phone,
  role,
  doctorProfile,
}: CreateUserValues): CreateUserInput => ({
  fullName,
  email,
  ...(phone && { phone }),
  role,
  ...(role === 'doctor' && { doctorProfile: doctorProfileBody(doctorProfile) }),
});

export const userEditorSchema = personalDataSchema.extend({ cpf: z.literal('').or(cpfField) });

export type UserEditorValues = z.infer<typeof userEditorSchema>;

export const userEditorValues = (user: AdminUserDetail): UserEditorValues => ({
  ...personalDataValues(user),
  cpf: '',
});

export const userEditorBody = ({ cpf, ...values }: UserEditorValues) => ({
  ...personalDataBody(values),
  ...(cpf && { cpf }),
});
