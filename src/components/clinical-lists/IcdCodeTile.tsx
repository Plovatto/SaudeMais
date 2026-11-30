import type { ReactNode } from 'react';
import { cx } from '@lib/cx';
import type { IcdCode } from './clinical-types';

export interface IcdCodeTileProps {
  icd: IcdCode;
  action?: ReactNode;
  children?: ReactNode;
  className?: string;
}

export function IcdCodeTile({ icd, action, children, className }: IcdCodeTileProps) {
  return (
    <div
      className={cx('rounded-tile border-border bg-surface-muted flex flex-col gap-2 border p-3', className)}
    >
      <div className="flex items-center gap-3">
        <span className="bg-role-soft text-role-text rounded-md px-2 py-1 text-xs font-semibold tabular-nums">
          {icd.code}
        </span>
        <span className="text-text min-w-0 flex-1 text-sm break-words">{icd.name}</span>
        {action}
      </div>
      {children}
    </div>
  );
}
