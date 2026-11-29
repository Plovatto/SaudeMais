import type { ReactNode } from 'react';
import { Avatar } from '@components/ui';

interface IdentityHeaderProps {
  name: string;
  seed: string;
  detail: ReactNode;
  meta?: ReactNode;
  aside?: ReactNode;
}

export function IdentityHeader({ name, seed, detail, meta, aside }: IdentityHeaderProps) {
  return (
    <div className="flex items-center gap-3">
      <Avatar name={name} seed={seed} size="lg" />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="text-text truncate text-sm font-semibold">{name}</p>
        <p className="text-text-secondary text-[0.8125rem] break-words">{detail}</p>
        {meta && <p className="text-text-muted text-xs">{meta}</p>}
      </div>
      {aside && <div className="flex shrink-0 flex-col items-end gap-1.5 self-start">{aside}</div>}
    </div>
  );
}
