import { formatCount } from '@lib/number';
import { useCountUp } from '@hooks/useCountUp';

export interface AnimatedNumberProps {
  value: number;
  format?: (value: number) => string;
}

export function AnimatedNumber({ value, format = formatCount }: AnimatedNumberProps) {
  return (
    <span key={value} className="motion-safe:animate-row-in inline-block tabular-nums">
      {format(value)}
    </span>
  );
}

export function CountUp({ value, format = formatCount }: AnimatedNumberProps) {
  const shown = useCountUp(value);
  return (
    <span className="tabular-nums">
      <span aria-hidden>{format(shown)}</span>
      <span className="sr-only">{format(value)}</span>
    </span>
  );
}
