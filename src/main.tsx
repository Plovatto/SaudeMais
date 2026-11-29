import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from '@app/App';
import { startAnalytics } from '@lib/analytics';
import { initI18n } from '@lib/i18n';
import { followSystemTheme } from '@lib/theme';
import { captureUrlFragment } from '@lib/url-fragment';
import '@/styles/index.css';

captureUrlFragment();
followSystemTheme();
startAnalytics();

const root = document.getElementById('root');
if (!root) throw new Error('Root element not found');

await initI18n();

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
