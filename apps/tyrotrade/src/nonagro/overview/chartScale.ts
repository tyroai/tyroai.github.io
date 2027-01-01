export function niceStep(max: number): number {
  const raw = Math.max(max, 1) / 3;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const unit = raw / pow;
  return (unit <= 1 ? 1 : unit <= 2 ? 2 : unit <= 5 ? 5 : 10) * pow;
}

export interface ChartScale {
  min: number;
  max: number;
  ticks: number[];
}

export function chartScale(values: number[]): ChartScale {
  const hi = Math.max(...values, 0);
  const lo = Math.min(...values, 0);
  const step = niceStep(Math.max(hi, -lo));
  const up = hi >= -lo ? 3 : Math.ceil(hi / step);
  const down = lo >= 0 ? 0 : -lo <= step / 2 ? 0.5 : Math.ceil(-lo / step);
  const ticks: number[] = [];
  for (let k = -Math.floor(down); k <= up; k++) ticks.push(k === 0 ? 0 : k * step);
  return { min: -down * step, max: up * step, ticks };
}
