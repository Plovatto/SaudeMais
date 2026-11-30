import { act, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { i18n } from '@lib/i18n';
import { chooseOption } from '@/test/dropdown';
import { openTab, renderApp, serveApi, testUser, type ApiRoute } from '@/test/render-app';
import type { AdminUser } from './users-api';

beforeEach(async () => {
  await act(() => i18n.changeLanguage('en'));
});

afterEach(async () => {
  await act(() => i18n.changeLanguage('pt'));
});

const SELF_ID = testUser().id;

const person = (id: string, fullName: string, overrides: Partial<AdminUser> = {}): AdminUser => ({
  id,
  fullName,
  email: `${id}@email.com`,
  phone: null,
  locale: null,
  roles: ['patient'],
  cpf: null,
  deactivatedAt: null,
  anonymizedAt: null,
  createdAt: '2026-11-01T12:00:00.000Z',
  exceedsSpecialtyLimit: false,
  ...overrides,
});

const joao = person('joao', 'João Silveira', { roles: ['patient', 'doctor'] });
const ana = person('ana', 'Ana Ferreira');
const me = person(SELF_ID, 'Ana Maria Silva', { roles: ['patient', 'admin'] });

const ok = (body: unknown, status = 200) => ({ status, body });
const page = (items: unknown[], total = items.length) => ({ items, page: 1, pageSize: 20, total });
const listOf =
  (...items: unknown[]): ApiRoute =>
  () =>
    ok(page(items, 45));

const detail = (user: AdminUser, doctorProfile: Record<string, unknown> | null = null) => ({
  ...user,
  doctorProfile,
});

const catalog: Record<string, ApiRoute> = {
  '/api/specialties': () =>
    ok([{ id: 'cardio', name: 'Cardiologia', council: 'CRM', appointmentDurationMin: 30, isActive: true }]),
  '/api/admin/policy': () => ok({ maxDoctorSpecialties: 2 }),
  '/api/units': () =>
    ok([
      {
        id: 'central',
        name: 'Unidade Central',
        address: 'Rua A, 1',
        phone: '+551133334444',
        isActive: true,
        hours: [],
      },
    ]),
};

const serve = (routes: Record<string, ApiRoute>) =>
  serveApi(['admin'], routes, { ...testUser(['admin']), locale: 'en' });

describe('admin users list in English', () => {
  it('shows the title, filters, rows and result count in English', async () => {
    serve({ '/api/admin/users': listOf(joao, me) });
    renderApp('/admin/usuarios');

    expect(await screen.findByRole('heading', { level: 1, name: 'Users' })).toBeInTheDocument();
    expect(screen.getByText('People with access to Saúde+ and what each one can do.')).toBeInTheDocument();
    const list = await screen.findByRole('region', { name: 'User list' });
    expect(within(list).getByText('Doctor')).toBeInTheDocument();
    expect(within(list).getByText('Administrator')).toBeInTheDocument();
    expect(within(list).getByText(`You · ${SELF_ID}@email.com`)).toBeInTheDocument();
    expect(screen.getByText('45 users found')).toBeInTheDocument();
    expect(screen.getAllByRole('tab').map((tab) => tab.textContent)).toEqual([
      'All',
      'Patients',
      'Doctors',
      'Administrators',
    ]);
    expect(screen.getByRole('searchbox', { name: 'Search users' })).toHaveAttribute(
      'placeholder',
      'Search by name or email',
    );
    expect(screen.getByRole('button', { name: /^Status/ })).toHaveTextContent('All statuses');
    expect(screen.getByRole('button', { name: 'New user' })).toBeInTheDocument();
  });

  it('shows the empty state in English', async () => {
    serve({ '/api/admin/users': () => ok(page([])) });
    renderApp('/admin/usuarios');

    expect(await screen.findByText('No users yet')).toBeInTheDocument();
    expect(screen.getByText('Accounts you create show up here.')).toBeInTheDocument();
  });
});

describe('user editor in English', () => {
  it('shows the sections, roles and security rows in English', async () => {
    serve({ '/api/admin/users': listOf(ana), '/api/admin/users/ana': () => ok(detail(ana)) });
    const { user } = renderApp('/admin/usuarios?usuario=ana');

    const dialog = await screen.findByRole('dialog', { name: 'Edit user' });
    expect(await within(dialog).findByRole('textbox', { name: 'Full name' })).toHaveValue('Ana Ferreira');
    expect(within(dialog).getByText(/^Joined /)).toBeInTheDocument();
    expect(within(dialog).getByText('Active')).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Save changes' })).toBeDisabled();

    await openTab(user, 'Roles');
    expect(await screen.findByText('Does not see patients through the schedule yet.')).toBeInTheDocument();
    expect(screen.getByText('No access to administration.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Make doctor' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Make admin' })).toBeInTheDocument();

    await openTab(user, 'Security');
    expect(await screen.findByText('Reset password')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Send reset link' })).toBeInTheDocument();
    expect(screen.getByRole('switch', { name: 'Active access' })).toBeInTheDocument();
  });

  it('confirms a deactivation with English texts', async () => {
    serve({
      '/api/admin/users': listOf(joao),
      '/api/admin/users/joao': () => ok(detail(joao)),
      '/api/admin/users/joao/deactivation-impact': () =>
        ok({ futureAppointmentsAsPatient: 2, futureAppointmentsAsDoctor: 1 }),
      '/api/admin/users/joao/deactivate': () =>
        ok(detail({ ...joao, deactivatedAt: '2026-11-13T12:00:00Z' })),
    });
    const { user } = renderApp('/admin/usuarios?usuario=joao');

    await openTab(user, 'Security');
    await user.click(await screen.findByRole('switch', { name: 'Active access' }));
    const dialog = await screen.findByRole('dialog', { name: "Deactivate João Silveira's account?" });
    expect(
      await within(dialog).findByText(
        /Will be cancelled: 2 future bookings as a patient and 1 future appointment as a doctor\./,
      ),
    ).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Deactivate' }));

    expect(await screen.findByText("João Silveira's account deactivated.")).toBeInTheDocument();
    expect(await screen.findByRole('note')).toHaveTextContent('This account is deactivated.');
  });
});

describe('doctor profile in English', () => {
  it('shows the form and validates the registry in English', async () => {
    serve({
      ...catalog,
      '/api/admin/users': listOf(ana),
      '/api/admin/users/ana': () => ok(detail(ana)),
    });
    const { user } = renderApp('/admin/usuarios?usuario=ana&secao=medico');

    const dialog = await screen.findByRole('dialog', { name: 'Make doctor' });
    expect(await within(dialog).findByText('Professional details')).toBeInTheDocument();
    expect(
      within(dialog).getByText('Fill in the professional details to give this account a doctor profile.'),
    ).toBeInTheDocument();
    await chooseOption(user, within(dialog).getByRole('button', { name: /^Add specialty/ }), 'Cardiologia');
    await user.type(within(dialog).getByRole('textbox', { name: 'CRM number' }), '0123');
    await user.click(within(dialog).getByRole('button', { name: 'Make doctor' }));

    expect(await screen.findByText(/with no leading zeros/)).toBeInTheDocument();
    expect(screen.getByText('Choose the registration state.')).toBeInTheDocument();
    expect(screen.getByText('Choose the unit.')).toBeInTheDocument();
  });

  it('shows the existing profile and the removal dialog in English', async () => {
    const profile = {
      specialties: [{ id: 'cardio', name: 'Cardiologia', council: 'CRM', rqe: '4521' }],
      council: 'CRM',
      unitId: 'central',
      unitName: 'Unidade Central',
      registryNumber: '123456',
      registryUf: 'SP',
    };
    serve({
      ...catalog,
      '/api/admin/users': listOf(joao),
      '/api/admin/users/joao': () => ok(detail(joao, profile)),
      '/api/admin/users/joao/deactivation-impact': () =>
        ok({ futureAppointmentsAsPatient: 0, futureAppointmentsAsDoctor: 3 }),
    });
    const { user } = renderApp('/admin/usuarios?usuario=joao&secao=medico');

    const dialog = await screen.findByRole('dialog', { name: 'Doctor profile' });
    expect(
      await within(dialog).findByText(
        'Specialties with upcoming appointments cannot be removed, and the unit only changes without upcoming appointments.',
      ),
    ).toBeInTheDocument();
    expect(within(dialog).getByText('The account stays active as a patient.')).toBeInTheDocument();
    expect(within(dialog).getByText('Primary')).toBeInTheDocument();
    expect(within(dialog).getByRole('textbox', { name: 'Cardiologia RQE' })).toHaveValue('4521');
    expect(within(dialog).getByText('1 of 2')).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Remove doctor profile' }));

    const confirm = await screen.findByRole('dialog', { name: "Remove João Silveira's doctor profile?" });
    expect(
      await within(confirm).findByText(
        '3 future appointments will be cancelled. The account stays as a patient.',
      ),
    ).toBeInTheDocument();
    expect(within(confirm).getByRole('button', { name: 'Remove profile' })).toBeInTheDocument();
  });
});

describe('create user in English', () => {
  it('shows the form, the role hints and the validation in English', async () => {
    serve({ ...catalog, '/api/admin/users': listOf(ana) });
    const { user } = renderApp('/admin/usuarios');

    await screen.findByRole('region', { name: 'User list' });
    await user.click(screen.getByRole('button', { name: 'New user' }));
    const form = await screen.findByRole('dialog', { name: 'New user' });
    expect(within(form).getByRole('textbox', { name: 'Email' })).toHaveAttribute(
      'placeholder',
      'name@email.com',
    );
    expect(
      within(form).getByText('This is where the person gets the link to create a password.'),
    ).toBeInTheDocument();
    await user.click(within(form).getByRole('button', { name: /^Role/ }));
    expect(await screen.findByRole('option', { name: /^Doctor/ })).toHaveTextContent(
      'Sees patients and manages their own schedule',
    );
    await user.click(screen.getByRole('option', { name: /^Doctor/ }));
    await waitFor(() => expect(within(form).getByRole('button', { name: /^Add specialty/ })).toBeEnabled());

    await user.click(within(form).getByRole('button', { name: 'Create user' }));
    expect(await within(form).findAllByText('Choose at least one specialty.')).not.toHaveLength(0);
  });
});
