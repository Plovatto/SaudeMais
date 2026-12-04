import { act, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiError, mockFetch, renderApp, type MockResponse } from '@/test/render-app';
import { i18n } from '@lib/i18n';

const UNSIGNED = { status: 'unsigned', intact: null, signedAt: null, certificate: null, environment: null };

const verification = (
  status: 'valid' | 'revoked',
  signature: Record<string, unknown> = UNSIGNED,
  patientCpf: string | null = null,
) => ({
  status,
  kind: 'certificate',
  issuedOn: '2026-11-20',
  doctor: { fullName: 'Dra. Helena Duarte', council: 'CRM', registryNumber: '123456', registryUf: 'SP' },
  patientCpf,
  signature,
});

const signedWith = (status: 'valid' | 'invalid', intact: boolean) => ({
  status,
  intact,
  signedAt: '2026-11-20T12:05:00.000Z',
  certificate: {
    subject: 'CN=Dra. Helena Duarte:CRM 123456/SP, OU=Certificado de demonstração',
    issuer: 'AC Demonstração Saúde+',
    serial: '9f2c4e1a7b3d5f6081a2c3d4e5f60718',
  },
  environment: 'demonstration',
});

function serve(response: MockResponse) {
  const paths: string[] = [];
  mockFetch((path) => {
    paths.push(path);
    return path.startsWith('/api/documents/verify/') ? response : undefined;
  });
  return paths;
}

afterEach(async () => {
  vi.restoreAllMocks();
  await act(() => i18n.changeLanguage('pt'));
});

describe('VerifyDocumentPage', { timeout: 15_000 }, () => {
  it('checks the code from the link without signing in and shows the doctor, never the patient', async () => {
    const paths = serve({ status: 200, body: verification('valid') });
    renderApp('/verificar?codigo=doc-7f3k2q');

    expect(await screen.findByRole('heading', { name: 'Documento válido' })).toBeVisible();
    expect(screen.getByText('Atestado')).toBeVisible();
    expect(screen.getByText('Dra. Helena Duarte')).toBeVisible();
    expect(screen.getByText('CRM 123456/SP')).toBeVisible();
    expect(screen.queryByText('CPF do paciente')).not.toBeInTheDocument();
    expect(paths).toContain('/api/documents/verify/DOC-7F3K2Q');
  });

  it('shows the masked CPF of the patient when the API sends it', async () => {
    serve({ status: 200, body: verification('valid', UNSIGNED, '***.982.247-**') });
    renderApp('/verificar?codigo=DOC-7F3K2Q');

    expect(await screen.findByText('***.982.247-**')).toBeVisible();
    expect(screen.getByText('CPF do paciente')).toBeVisible();
  });

  it('confirms a valid signature with the certificate', async () => {
    serve({ status: 200, body: verification('valid', signedWith('valid', true)) });
    renderApp('/verificar?codigo=DOC-7F3K2Q');

    expect(await screen.findByText('Assinatura válida')).toBeVisible();
    expect(screen.getByText('Ambiente de demonstração')).toBeVisible();
    expect(screen.getByText('AC Demonstração Saúde+')).toBeVisible();
    expect(screen.getByText(/CN=Dra. Helena Duarte/)).toBeVisible();
  });

  it('flags a tampered document and tells when there is no signature', async () => {
    serve({ status: 200, body: verification('valid', signedWith('invalid', false)) });
    renderApp('/verificar?codigo=DOC-7F3K2Q');

    expect(await screen.findByRole('heading', { name: 'Documento alterado' })).toBeVisible();
    expect(screen.getByText('Assinatura inválida')).toBeVisible();
    expect(
      screen.getByText('A assinatura não confere ou o conteúdo foi alterado depois de assinado.'),
    ).toBeVisible();
  });

  it('marks a document still awaiting its signature', async () => {
    serve({
      status: 200,
      body: verification('valid', { ...UNSIGNED, status: 'pending' }),
    });
    renderApp('/verificar?codigo=DOC-7F3K2Q');

    expect(await screen.findByRole('heading', { name: 'Aguardando assinatura' })).toBeVisible();
    expect(screen.getByText('Assinatura pendente')).toBeVisible();
  });

  it('shows a document without a digital signature', async () => {
    serve({ status: 200, body: verification('valid') });
    renderApp('/verificar?codigo=DOC-7F3K2Q');

    expect(await screen.findByText('Sem assinatura digital')).toBeVisible();
    expect(screen.queryByText('Ambiente de demonstração')).toBeNull();
  });

  it('shows a revoked document', async () => {
    serve({ status: 200, body: verification('revoked') });
    renderApp('/verificar?codigo=DOC-7F3K2Q');

    expect(await screen.findByRole('heading', { name: 'Documento revogado' })).toBeVisible();
    expect(screen.getByText('O médico revogou este documento. Ele não tem mais validade.')).toBeVisible();
  });

  it('says when the code does not exist', async () => {
    serve(apiError(404, 'NOT_FOUND'));
    renderApp('/verificar?codigo=DOC-000000');

    expect(await screen.findByRole('heading', { name: 'Código não encontrado' })).toBeVisible();
  });

  it('validates the typed code before asking the API, in English on the English path', async () => {
    await act(() => i18n.changeLanguage('en'));
    const paths = serve({ status: 200, body: verification('valid') });
    const { user } = renderApp('/en/verify');

    const input = await screen.findByLabelText(/Verification code/);
    await user.type(input, 'EX-123');
    await user.click(screen.getByRole('button', { name: 'Verify' }));
    expect(await screen.findByText('Use the format DOC-XXXXXX.')).toBeVisible();
    expect(paths.some((path) => path.startsWith('/api/documents/verify/'))).toBe(false);

    await user.clear(input);
    await user.type(input, 'doc-7f3k2q');
    await user.click(screen.getByRole('button', { name: 'Verify' }));

    expect(await screen.findByRole('heading', { name: 'Valid document' })).toBeVisible();
    await waitFor(() => expect(paths).toContain('/api/documents/verify/DOC-7F3K2Q'));
  });

  it('accepts the 10-character codes of new documents', async () => {
    await act(() => i18n.changeLanguage('en'));
    const paths = serve({ status: 200, body: verification('valid') });
    const { user } = renderApp('/en/verify');

    await user.type(await screen.findByLabelText(/Verification code/), 'doc-7f3k2q8g4m');
    await user.click(screen.getByRole('button', { name: 'Verify' }));

    expect(await screen.findByRole('heading', { name: 'Valid document' })).toBeVisible();
    await waitFor(() => expect(paths).toContain('/api/documents/verify/DOC-7F3K2Q8G4M'));
  });

  it.each(['DOC-7F3K2', 'DOC-7F3K2Q8', 'DOC-7F3K2Q8G4', 'DOC-7F3K2I'])(
    'rejects the code %s without asking the API',
    async (code) => {
      await act(() => i18n.changeLanguage('en'));
      const paths = serve({ status: 200, body: verification('valid') });
      const { user } = renderApp('/en/verify');

      await user.type(await screen.findByLabelText(/Verification code/), code);
      await user.click(screen.getByRole('button', { name: 'Verify' }));

      expect(await screen.findByText('Use the format DOC-XXXXXX.')).toBeVisible();
      expect(paths.some((path) => path.startsWith('/api/documents/verify/'))).toBe(false);
    },
  );

  it('does not ask the API for a linked code longer than 10 characters', async () => {
    const paths = serve({ status: 200, body: verification('valid') });
    renderApp('/verificar?codigo=DOC-7F3K2Q8G4M2');

    expect(await screen.findByLabelText(/Código de verificação/)).toBeVisible();
    expect(paths.some((path) => path.startsWith('/api/documents/verify/'))).toBe(false);
  });
});
