import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as install from '@lib/pwa/install';
import { InstallAppSection } from './InstallAppSection';

vi.mock('@lib/pwa/install', () => ({ useInstallMode: vi.fn(), promptInstall: vi.fn() }));

beforeEach(() => {
  vi.mocked(install.promptInstall).mockReset();
});

describe('InstallAppSection', () => {
  it('is hidden when the app cannot or need not be installed', () => {
    vi.mocked(install.useInstallMode).mockReturnValue('hidden');
    render(<InstallAppSection />);

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('asks the browser to install when it offered a prompt', async () => {
    vi.mocked(install.useInstallMode).mockReturnValue('prompt');
    const user = userEvent.setup();
    render(<InstallAppSection />);

    await user.click(screen.getByRole('button', { name: 'Instalar' }));

    expect(install.promptInstall).toHaveBeenCalledOnce();
  });

  it('explains Add to Home Screen on iPhone and iPad', async () => {
    vi.mocked(install.useInstallMode).mockReturnValue('guide');
    const user = userEvent.setup();
    render(<InstallAppSection />);

    await user.click(screen.getByRole('button', { name: 'Como instalar' }));

    expect(await screen.findByRole('dialog', { name: 'Instalar no iPhone ou iPad' })).toBeInTheDocument();
    expect(screen.getByText(/Adicionar à Tela de Início/)).toBeInTheDocument();
    expect(install.promptInstall).not.toHaveBeenCalled();
  });
});
