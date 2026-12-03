import { useState } from 'react';
import { promptInstall, useInstallMode } from '@lib/pwa/install';
import { InstallGuideDialog } from './InstallGuideDialog';

export function useInstallApp() {
  const mode = useInstallMode();
  const [guideOpen, setGuideOpen] = useState(false);
  const install = () => {
    if (mode === 'prompt') void promptInstall();
    else setGuideOpen(true);
  };
  const dialog = <InstallGuideDialog open={guideOpen} onClose={() => setGuideOpen(false)} />;
  return { mode, install, dialog };
}
