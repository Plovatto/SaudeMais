import { ViewTransition, type ReactElement } from 'react';

export function Morph({ name, children }: { name?: string | undefined; children: ReactElement }) {
  if (!name) return children;
  return (
    <ViewTransition name={name} share="morph" default="none">
      {children}
    </ViewTransition>
  );
}
