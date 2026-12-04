import { screen, waitFor, within } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';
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
    signature: { status: 'pending', signedAt: null, certificate: null },
    content: {
      type: 'simple',
      items: [{ medication: 'Dipirona', dosage: 'Se dor', instructions: null, quantity: null }],
    },
    validUntil: null,
    ...overrides,
  }) as ClinicalDocument;

const SIGNED: ClinicalDocument['signature'] = {
  status: 'signed',
  signedAt: '2020-01-10T13:25:00.000Z',
  certificate: {
    subject: 'CN=Dra. Helena Duarte:CRM 123456/SP, OU=Certificado de demonstração',
    issuer: 'AC Demonstração Saúde+',
    serial: '9f2c4e1a7b3d5f6081a2c3d4e5f60718',
  },
};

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

const openIssued = async (user: UserEvent) =>
  user.click(await screen.findByRole('button', { name: 'Documentos emitidos' }));

describe('DocumentsSection', { timeout: 15_000 }, () => {
  it('lists the issued documents and issues a prescription with the medications written', async () => {
    const { calls } = serveDoctor([prescription('d1')]);
    const { user } = renderSection();

    await openIssued(user);
    expect(await screen.findByText('DOC-7F3K2Q')).toBeVisible();
    expect(screen.getByText(/Emitido em 10\/01\/2020, 10:20/)).toBeVisible();
    await user.keyboard('{Escape}');
    await user.click(await screen.findByRole('button', { name: 'Receita' }));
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
        type: 'simple',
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

  it('sends the days of use of each medication and leaves them out for ongoing use', async () => {
    const { calls } = serveDoctor([]);
    const { user } = renderSection();

    await user.click(await screen.findByRole('button', { name: 'Receita' }));
    const sheet = within(await screen.findByRole('dialog', { name: 'Nova receita' }));
    await user.type(sheet.getByLabelText('Medicamento'), 'Cefalexina 500 mg');
    await user.type(sheet.getByLabelText('Posologia'), '1 cápsula de 6 em 6 horas');
    await user.type(sheet.getByLabelText('Dias de uso'), '400');
    await user.click(sheet.getByRole('button', { name: 'Emitir receita' }));
    expect(await sheet.findByText('Use de 1 a 365 dias ou deixe em branco para uso contínuo.')).toBeVisible();
    await user.clear(sheet.getByLabelText('Dias de uso'));
    await user.type(sheet.getByLabelText('Dias de uso'), '7');
    await user.click(sheet.getByRole('button', { name: 'Adicionar medicamento' }));
    await user.type(sheet.getAllByLabelText('Medicamento')[1] as HTMLElement, 'Losartana 50 mg');
    await user.type(sheet.getAllByLabelText('Posologia')[1] as HTMLElement, '1 comprimido pela manhã');
    await user.click(sheet.getByRole('button', { name: 'Emitir receita' }));

    await waitFor(() =>
      expect(posted(calls, LIST)[0]?.body).toMatchObject({
        content: {
          items: [
            { medication: 'Cefalexina 500 mg', days: 7 },
            { medication: 'Losartana 50 mg', dosage: '1 comprimido pela manhã' },
          ],
        },
      }),
    );
    const items = (posted(calls, LIST)[0]?.body as { content: { items: object[] } }).content.items;
    expect(items[1]).not.toHaveProperty('days');
  });

  it('reveals the fields of each prescription type and sends them', async () => {
    const { calls } = serveDoctor([]);
    const { user } = renderSection();

    await user.click(await screen.findByRole('button', { name: 'Receita' }));
    const sheet = within(await screen.findByRole('dialog', { name: 'Nova receita' }));
    expect(sheet.queryByLabelText('Idade do paciente')).toBeNull();
    await user.click(sheet.getByRole('radio', { name: 'Antimicrobiano' }));
    expect(await sheet.findByText('Validade de 10 dias')).toBeVisible();
    await user.type(sheet.getByLabelText('Medicamento'), 'Amoxicilina 500 mg');
    await user.type(sheet.getByLabelText('Posologia'), '8/8 h');
    await user.click(sheet.getByRole('button', { name: 'Emitir receita' }));
    expect(await sheet.findByText('Informe a idade em anos, de 0 a 130.')).toBeVisible();
    expect(sheet.getByText('Escolha o sexo do paciente.')).toBeVisible();
    await user.type(sheet.getByLabelText('Idade do paciente'), '34');
    await user.click(sheet.getByRole('radio', { name: 'Feminino' }));
    await user.click(sheet.getByRole('radio', { name: 'Controle especial' }));
    expect(await sheet.findByLabelText('Endereço do paciente')).toBeVisible();
    await user.click(sheet.getByRole('radio', { name: 'Antimicrobiano' }));
    await user.click(sheet.getByRole('button', { name: 'Emitir receita' }));

    await waitFor(() => expect(posted(calls, LIST)).toHaveLength(1));
    expect(posted(calls, LIST)[0]?.body).toMatchObject({
      content: { type: 'antimicrobial', patientAge: 34, patientSex: 'female' },
    });
  });

  it('issues a special control prescription held until it is signed', async () => {
    const { calls } = serveDoctor([]);
    const { user } = renderSection();

    await user.click(await screen.findByRole('button', { name: 'Receita' }));
    const sheet = within(await screen.findByRole('dialog', { name: 'Nova receita' }));
    await user.click(sheet.getByRole('radio', { name: 'Controle especial' }));
    await user.type(sheet.getByLabelText('Medicamento'), 'Clonazepam 2 mg');
    await user.type(sheet.getByLabelText('Posologia'), '1 à noite');
    await user.click(sheet.getByRole('button', { name: 'Emitir receita' }));
    expect(await sheet.findByText(/Informe o endereço/)).toBeVisible();
    await user.type(sheet.getByLabelText('Endereço do paciente'), 'Rua das Flores, 123');
    await user.click(sheet.getByRole('button', { name: 'Emitir receita' }));

    await waitFor(() => expect(posted(calls, LIST)).toHaveLength(1));
    expect(posted(calls, LIST)[0]?.body).toMatchObject({
      content: { type: 'special_control', patientAddress: 'Rua das Flores, 123' },
    });
    expect(
      await screen.findByText(
        'Receita emitida. Ela chega ao paciente assim que a assinatura digital for concluída.',
      ),
    ).toBeVisible();
  });

  it('shows the signature state, the validity and the seal details', async () => {
    serveDoctor([
      prescription('d1', {
        signature: SIGNED,
        content: { type: 'antimicrobial', patientAge: 34, patientSex: 'female', items: [] },
        validUntil: '2020-01-19',
      }),
      prescription('d2', { verificationCode: 'DOC-8G4M3R' }),
    ]);
    const { user } = renderSection();

    await openIssued(user);
    expect(await screen.findByText('Receita de antimicrobiano')).toBeVisible();
    expect(screen.getByText('Assinado digitalmente')).toBeVisible();
    expect(screen.getByText('Aguardando assinatura')).toBeVisible();
    expect(screen.getByText('Válida até 19/01/2020')).toBeVisible();
    const details = screen.getByRole('button', { name: 'Detalhes da assinatura' });
    expect(details).toHaveAttribute('aria-expanded', 'false');
    await user.click(details);
    expect(await screen.findByText('AC Demonstração Saúde+')).toBeVisible();
    expect(screen.getByText('9f2c4e1a7b3d5f6081a2c3d4e5f60718')).toBeVisible();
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

  it('leaves the end empty when the appointment ends at midnight', async () => {
    const { calls } = serveDoctor([]);
    const { user } = renderSection(
      appointment('a1', {
        status: 'confirmed',
        startsAt: '2020-01-11T02:30:00.000Z',
        endsAt: '2020-01-11T03:00:00.000Z',
      }),
    );

    await user.click(await screen.findByRole('button', { name: 'Declaração de comparecimento' }));
    const sheet = within(await screen.findByRole('dialog', { name: 'Nova declaração de comparecimento' }));
    expect(sheet.getByLabelText('Chegada')).toHaveValue('23:30');
    expect(sheet.getByLabelText('Saída')).toHaveValue('');
    await user.click(sheet.getByRole('button', { name: 'Emitir declaração' }));

    expect(posted(calls, LIST)).toHaveLength(0);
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

    await openIssued(user);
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

    await openIssued(user);
    expect(await screen.findByText('Dra. Helena Duarte')).toBeVisible();
    expect(screen.getByText('Emitido em 10/01/2020, 10:20')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Baixar Receita em PDF' }));

    await waitFor(() => expect(click).toHaveBeenCalledOnce());
    expect((click.mock.contexts[0] as HTMLAnchorElement).download).toBe('receita-DOC-7F3K2Q.pdf');
    expect(
      calls.find((call) => call.url.pathname === '/api/patient/documents')?.url.searchParams.get('bookingId'),
    ).toBe('a1');
  });

  it('holds a special control prescription until it is signed', async () => {
    serveApi(['patient'], {
      '/api/patient/documents': () => ({
        status: 200,
        body: page([
          prescription('d1', {
            content: { type: 'special_control', items: [] },
            validUntil: '2020-02-08',
          }),
        ]),
      }),
    });
    const { user } = renderRouter(
      createMemoryRouter([{ path: '/', element: <PatientDocuments bookingId="a1" /> }]),
      { signedInAs: ['patient'] },
    );

    await openIssued(user);
    expect(await screen.findByText('Receita de controle especial')).toBeVisible();
    expect(screen.getByText('Disponível para baixar depois da assinatura digital.')).toBeVisible();
    expect(
      screen.getByRole('button', {
        name: 'Receita de controle especial disponível depois da assinatura digital',
      }),
    ).toBeDisabled();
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
