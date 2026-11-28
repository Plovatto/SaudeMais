import { formatCount } from '@lib/number';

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
