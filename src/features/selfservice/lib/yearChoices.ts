export function yearChoices(years: number[], selected: number | null, thisYear: number): number[] {
  const set = new Set(years.length ? years : [thisYear])
  if (selected != null) set.add(selected)
  return [...set].sort((a, b) => b - a)
}
