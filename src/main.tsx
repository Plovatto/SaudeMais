import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from '@app/App';
import { startAnalytics } from '@lib/analytics';
import { initI18n } from '@lib/i18n';
import { followSystemTheme } from '@lib/theme';
import '@/styles/index.css';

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
