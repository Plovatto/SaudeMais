import { QueryClientProvider } from '@tanstack/react-query';
import { createBrowserRouter, RouterProvider } from 'react-router';
import { PwaRuntime } from '@components/layout/PwaRuntime';
import { SplashGate } from '@components/layout/SplashGate';
import { ToastProvider } from '@components/ui';
import { createQueryClient, refetchOnLanguageChange } from '@lib/query-client';
import { routes } from './routes';

const router = createBrowserRouter(routes, { basename: import.meta.env.BASE_URL });
const navigateTo = (url: string) => void router.navigate(url);
const queryClient = createQueryClient();
refetchOnLanguageChange(queryClient);

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <PwaRuntime onNavigate={navigateTo} />
        <SplashGate>
          <RouterProvider router={router} />
        </SplashGate>
      </ToastProvider>
    </QueryClientProvider>
  );
}
