import type { ReactNode } from 'react';

interface MockDescriptionProps {
  label: string;
  children: ReactNode;
  className?: string;
}

export function MockDescription({ label, children, className }: MockDescriptionProps) {
  return (
    <>
      <div aria-hidden inert className={className}>
        {children}
      </div>
      <p className="sr-only">{label}</p>
    </>
  );
}
