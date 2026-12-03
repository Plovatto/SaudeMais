import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '@components/ui';
import * as push from '@lib/pwa/push';
import { pushOptedIn, setPushOptIn } from '@lib/pwa/push-optin';
import { disablePush, enablePush } from '@lib/pwa/push-sync';
import { PushNotificationsSection } from './PushNotificationsSection';

const server = vi.hoisted((): { publicKey: string | null } => ({ publicKey: 'KEY' }));

vi.mock('@lib/pwa/push', async () => ({
  ...(await vi.importActual<Record<string, unknown>>('@lib/pwa/push')),
  pushSupported: vi.fn(),
  pushPermission: vi.fn(),
  currentPushSubscription: vi.fn(),
}));

vi.mock('@lib/pwa/push-sync', () => ({ enablePush: vi.fn(), disablePush: vi.fn() }));

vi.mock('@lib/api/push-api', async () => {
  const { queryOptions } = await import('@tanstack/react-query');
  return {
    pushConfigQuery: queryOptions({
      queryKey: ['push', 'config'],
      queryFn: () => Promise.resolve({ publicKey: server.publicKey }),
      select: ({ publicKey }) => publicKey,
    }),
  };
});

const subscription = {} as PushSubscription;

const requestPermission = vi.fn();

function renderSection() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <PushNotificationsSection userId="user-1" />
      </ToastProvider>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  localStorage.clear();
  requestPermission.mockReset().mockResolvedValue('granted');
  vi.stubGlobal('Notification', { requestPermission });
  server.publicKey = 'KEY';
  vi.mocked(push.pushSupported).mockReturnValue(true);
  vi.mocked(push.pushPermission).mockReturnValue('default');
  vi.mocked(push.currentPushSubscription).mockResolvedValue(null);
  vi.mocked(enablePush).mockReset();
  vi.mocked(disablePush).mockReset();
});

describe('PushNotificationsSection', () => {
  it('is not shown when the browser cannot receive push', () => {
    vi.mocked(push.pushSupported).mockReturnValue(false);
    renderSection();

    expect(screen.queryByRole('switch')).not.toBeInTheDocument();
  });

  it('is not shown when the server has no push key', async () => {
    server.publicKey = null;
    renderSection();

    await waitFor(() => expect(push.currentPushSubscription).toHaveBeenCalled());
    expect(screen.queryByRole('switch')).not.toBeInTheDocument();
  });

  it('turns notifications on only after the tap and remembers the choice for this account', async () => {
    vi.mocked(enablePush).mockImplementation(() => {
      vi.mocked(push.currentPushSubscription).mockResolvedValue(subscription);
      return Promise.resolve('granted');
    });
    const user = userEvent.setup();
    renderSection();

    const toggle = await screen.findByRole('switch', { name: 'Notificações neste dispositivo' });
    expect(toggle).toHaveAttribute('aria-checked', 'false');
    expect(enablePush).not.toHaveBeenCalled();

    await user.click(toggle);

    expect(requestPermission).toHaveBeenCalledOnce();
    await waitFor(() => expect(enablePush).toHaveBeenCalledWith('KEY', 'granted'));
    await waitFor(() => expect(toggle).toHaveAttribute('aria-checked', 'true'));
    expect(pushOptedIn('user-1')).toBe(true);
    expect(pushOptedIn('user-2')).toBe(false);
  });

  it('turns notifications off and removes the subscription', async () => {
    vi.mocked(push.pushPermission).mockReturnValue('granted');
    vi.mocked(push.currentPushSubscription).mockResolvedValue(subscription);
    setPushOptIn('user-1', true);
    vi.mocked(disablePush).mockImplementation(() => {
      vi.mocked(push.currentPushSubscription).mockResolvedValue(null);
      return Promise.resolve();
    });
    const user = userEvent.setup();
    renderSection();

    const toggle = await screen.findByRole('switch', { name: 'Notificações neste dispositivo' });
    await waitFor(() => expect(toggle).toHaveAttribute('aria-checked', 'true'));
    await user.click(toggle);

    expect(disablePush).toHaveBeenCalledOnce();
    await waitFor(() => expect(toggle).toHaveAttribute('aria-checked', 'false'));
    expect(pushOptedIn('user-1')).toBe(false);
  });

  it('explains how to unblock notifications when the browser denied them', async () => {
    vi.mocked(push.pushPermission).mockReturnValue('denied');
    renderSection();

    const toggle = await screen.findByRole('switch', { name: 'Notificações neste dispositivo' });
    expect(toggle).toBeDisabled();
    expect(screen.getByText(/bloqueadas para este site/)).toBeInTheDocument();
  });

  it('shows the error and keeps the switch off when subscribing fails', async () => {
    vi.mocked(enablePush).mockRejectedValue(new Error('offline'));
    const user = userEvent.setup();
    renderSection();

    const toggle = await screen.findByRole('switch', { name: 'Notificações neste dispositivo' });
    await user.click(toggle);

    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(toggle).toHaveAttribute('aria-checked', 'false');
    expect(pushOptedIn('user-1')).toBe(false);
  });
});
