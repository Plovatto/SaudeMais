export type ChartPoint = readonly [x: number, y: number];

export function smoothPath(points: readonly ChartPoint[]): string {
  return points
    .map(([x, y], index) => {
      if (index === 0) return `M${x.toFixed(2)},${y.toFixed(2)}`;
      const [px = 0, py = 0] = points[index - 1] ?? [];
      const mid = ((px + x) / 2).toFixed(2);
      return `C${mid},${py.toFixed(2)} ${mid},${y.toFixed(2)} ${x.toFixed(2)},${y.toFixed(2)}`;
    })
    .join(' ');
}
