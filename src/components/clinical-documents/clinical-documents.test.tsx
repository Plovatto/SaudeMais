import { screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createMemoryRouter } from 'react-router';
import { appointment, PAST } from '@/test/doctor-fixtures';
import { apiError, renderRouter, serveApi, type ApiCall, type MockResponse } from '@/test/render-app';
import type { DoctorAppointment } from '@lib/api/models';
import type { ClinicalDocument } from './documents-api';
import { DocumentsSection } from './DocumentsSection';
import { PatientDocuments } from './PatientDocuments';

const STARTED = appointment('a1', {
  status: 'confirmed',
  startsAt: '2020-01-10T13:00:00.000Z',
  endsAt: '2020-01-10T13:30:00.000Z',
});
const LIST = '/api/doctor/appointments/a1/documents';

const doctor = { fullName: 'Dra. Helena Duarte', council: 'CRM', registryNumber: '123456', registryUf: 'SP' };

const prescription = (id: string, overrides: Partial<ClinicalDocument> = {}): ClinicalDocument =>
  ({
    id,
    bookingId: 'a1',
    kind: 'prescription',
    verificationCode: 'DOC-7F3K2Q',
    locale: 'pt',
    issuedAt: '2020-01-10T13:20:00.000Z',
    revokedAt: null,
    revokeReason: null,
    appointmentStartsAt: PAST,
    doctor,
    content: { items: [{ medication: 'Dipirona', dosage: 'Se dor', instructions: null, quantity: null }] },
    ...overrides,
  }) as ClinicalDocument;

const page = (items: ClinicalDocument[]) => ({ items, page: 1, pageSize: 10, total: items.length });

const posted = (calls: ApiCall[], path: string) =>
  calls.filter((call) => call.method === 'POST' && call.url.pathname === path);

function renderSection(target: DoctorAppointment = STARTED) {
  return renderRouter(
    createMemoryRouter([{ path: '/', element: <DocumentsSection appointment={target} /> }]),
    {
      signedInAs: ['doctor'],
    },
  );
}

function serveDoctor(
  items: ClinicalDocument[],
  issue: (body: unknown) => MockResponse = () => ({ status: 201, body: prescription('d9') }),
) {
  let current = items;
  return serveApi(['doctor'], {
    [LIST]: (method, body) => {
      if (method === 'GET') return { status: 200, body: page(current) };
      const response = issue(body);
      if (response.status === 201) current = [response.body as ClinicalDocument, ...current];
      return response;
    },
    '/api/doctor/documents/d1/revoke': (_method, body) => {
      const { reason } = body as { reason: string };
      current = current.map((item) =>
        item.id === 'd1' ? { ...item, revokedAt: '2020-01-10T14:00:00.000Z', revokeReason: reason } : item,
      );
      return { status: 200, body: current[0] };
    },
  });
}

afterEach(() => vi.restoreAllMocks());

describe('DocumentsSection', { timeout: 15_000 }, () => {
  it('lists the issued documents and issues a prescription with the medications written', async () => {
    const { calls } = serveDoctor([prescription('d1')]);
    const { user } = renderSection();

    expect(await screen.findByText('DOC-7F3K2Q')).toBeVisible();
    expect(screen.getByText(/Emitido em 10\/01\/2020, 10:20/)).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Receita' }));
    const sheet = within(await screen.findByRole('dialog', { name: 'Nova receita' }));
    await user.click(sheet.getByRole('button', { name: 'Emitir receita' }));
    expect(await sheet.findByText('Informe o medicamento, com até 120 caracteres.')).toBeVisible();
    await user.type(sheet.getByLabelText('Medicamento'), 'Amoxicilina 500 mg');
    await user.type(sheet.getByLabelText('Posologia'), '1 cápsula de 8 em 8 horas');
    await user.click(sheet.getByRole('button', { name: 'Adicionar medicamento' }));
    expect(sheet.getByText('2 de 20 medicamentos')).toBeVisible();
    await user.click(sheet.getByRole('button', { name: 'Remover o medicamento 2' }));
    await waitFor(() => expect(sheet.getByText('1 de 20 medicamentos')).toBeVisible());
    await user.click(sheet.getByRole('button', { name: 'Emitir receita' }));

    expect(await screen.findByText('Receita emitida. O paciente já pode baixar.')).toBeVisible();
    expect(posted(calls, LIST)[0]?.body).toEqual({
      kind: 'prescription',
      content: {
        items: [
          {
            medication: 'Amoxicilina 500 mg',
            dosage: '1 cápsula de 8 em 8 horas',
            quantity: null,
            instructions: null,
          },
        ],
      },
    });
  });

  it('asks for the CID only when the patient allows it', async () => {
    const { calls } = serveDoctor([]);
    const { user } = renderSection();

    await user.click(await screen.findByRole('button', { name: 'Atestado' }));
    const sheet = within(await screen.findByRole('dialog', { name: 'Novo atestado' }));
    expect(sheet.queryByLabelText('CID-10')).toBeNull();
    await user.click(sheet.getByRole('button', { name: 'Um dia a mais' }));
    expect(sheet.getByText(/2 dias, até/)).toBeVisible();
    await user.click(sheet.getByRole('switch', { name: 'Incluir o CID' }));
    await user.click(sheet.getByRole('button', { name: 'Emitir atestado' }));
    expect(await sheet.findByText('Informe o CID ou desligue a inclusão.')).toBeVisible();
    await user.type(sheet.getByLabelText('CID-10'), 'j11');
    await user.click(sheet.getByRole('button', { name: 'Emitir atestado' }));

    await waitFor(() => expect(posted(calls, LIST)).toHaveLength(1));
    expect(posted(calls, LIST)[0]?.body).toEqual({
      kind: 'certificate',
      content: { startDate: '2020-01-10', days: 2, includeCid: true, cid: 'J11', note: null },
    });
  });

  it('prefills the declaration with the appointment period', async () => {
    const { calls } = serveDoctor([]);
    const { user } = renderSection();

    await user.click(await screen.findByRole('button', { name: 'Declaração de comparecimento' }));
    const sheet = within(await screen.findByRole('dialog', { name: 'Nova declaração de comparecimento' }));
    expect(sheet.getByLabelText('Chegada')).toHaveValue('10:00');
    expect(sheet.getByLabelText('Saída')).toHaveValue('10:30');
    await user.click(sheet.getByRole('button', { name: 'Emitir declaração' }));

    await waitFor(() => expect(posted(calls, LIST)).toHaveLength(1));
    expect(posted(calls, LIST)[0]?.body).toEqual({
      kind: 'attendance_declaration',
      content: { startsAt: '2020-01-10T13:00:00.000Z', endsAt: '2020-01-10T13:30:00.000Z', note: null },
    });
  });

  it('shows the API refusal in the sheet', async () => {
    serveDoctor([], () => apiError(409, 'DOCUMENT_LIMIT'));
    const { user } = renderSection();

    await user.click(await screen.findByRole('button', { name: 'Declaração de comparecimento' }));
    const sheet = within(await screen.findByRole('dialog', { name: 'Nova declaração de comparecimento' }));
    await user.click(sheet.getByRole('button', { name: 'Emitir declaração' }));

    expect(await sheet.findByText('Esta consulta já tem o máximo de documentos.')).toBeVisible();
  });

  it('revokes a document with the reason and shows it as revoked', async () => {
    const { calls } = serveDoctor([prescription('d1')]);
    const { user } = renderSection();

    await user.click(await screen.findByRole('button', { name: 'Revogar Receita DOC-7F3K2Q' }));
    const dialog = within(await screen.findByRole('dialog', { name: 'Revogar documento' }));
    await user.click(dialog.getByRole('button', { name: 'Revogar' }));
    expect(await dialog.findByText('Informe o motivo, com até 300 caracteres.')).toBeVisible();
    await user.type(dialog.getByLabelText(/Motivo/), 'Dose errada');
    await user.click(dialog.getByRole('button', { name: 'Revogar' }));

    expect(await screen.findByText('Revogado em 10/01/2020. Motivo: Dose errada')).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Revogar Receita DOC-7F3K2Q' })).toBeNull();
    expect(posted(calls, '/api/doctor/documents/d1/revoke')[0]?.body).toEqual({ reason: 'Dose errada' });
  });
});

describe('PatientDocuments', { timeout: 15_000 }, () => {
  it('lists the documents of the appointment and downloads the PDF', async () => {
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:receita');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    const { calls } = serveApi(['patient'], {
      '/api/patient/documents': () => ({ status: 200, body: page([prescription('d1')]) }),
      '/api/patient/documents/d1/pdf': () => ({ status: 200, body: '%PDF' }),
    });
    const { user } = renderRouter(
      createMemoryRouter([{ path: '/', element: <PatientDocuments bookingId="a1" /> }]),
      {
        signedInAs: ['patient'],
      },
    );

    expect(await screen.findByText('Dra. Helena Duarte · 10/01/2020, 10:20')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Baixar Receita em PDF' }));

    await waitFor(() => expect(click).toHaveBeenCalledOnce());
    expect((click.mock.contexts[0] as HTMLAnchorElement).download).toBe('receita-DOC-7F3K2Q.pdf');
    expect(
      calls.find((call) => call.url.pathname === '/api/patient/documents')?.url.searchParams.get('bookingId'),
    ).toBe('a1');
  });

  it('stays hidden while the appointment has no documents', async () => {
    const { calls } = serveApi(['patient'], {
      '/api/patient/documents': () => ({ status: 200, body: page([]) }),
    });
    renderRouter(createMemoryRouter([{ path: '/', element: <PatientDocuments bookingId="a1" /> }]), {
      signedInAs: ['patient'],
    });

    await waitFor(() =>
      expect(calls.some((call) => call.url.pathname === '/api/patient/documents')).toBe(true),
    );
    expect(screen.queryByRole('heading', { name: 'Documentos' })).toBeNull();
  });
});
