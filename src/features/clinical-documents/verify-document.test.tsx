import { act, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiError, mockFetch, renderApp, type MockResponse } from '@/test/render-app';
import { i18n } from '@lib/i18n';

const verification = (status: 'valid' | 'revoked') => ({
  status,
  kind: 'certificate',
  issuedOn: '2026-11-20',
  doctor: { fullName: 'Dra. Helena Duarte', council: 'CRM', registryNumber: '123456', registryUf: 'SP' },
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
    expect(paths).toContain('/api/documents/verify/DOC-7F3K2Q');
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
});
