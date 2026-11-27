import { useCountUp } from '@hooks/useCountUp';
import { formatCount } from '@lib/number';

export interface CountUpProps {
  value: number;
  format?: (value: number) => string;
}

export function CountUp({ value, format = formatCount }: CountUpProps) {
  const current = useCountUp(value);
  if (current === value) return format(value);
  return (
    <>
      <span className="sr-only">{format(value)}</span>
      <span aria-hidden>{format(current)}</span>
    </>
  );
}
