const TICKS = 4;

export function axisTop(max: number) {
  const raw = Math.max(1, max / TICKS);
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((factor) => factor * magnitude).find((value) => value >= raw) ?? raw;
  return { step, top: step * Math.max(1, Math.ceil(max / step)) };
}
