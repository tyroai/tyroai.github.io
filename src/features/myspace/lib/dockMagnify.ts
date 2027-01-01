
export function dockTarget(
  center: number,
  focus: number | null,
  peak: number,
  distance: number,
): number {
  if (focus === null) return 1
  const reach = Math.abs(focus - center) / distance
  return reach < 1 ? 1 + (peak - 1) * Math.cos((reach * Math.PI) / 2) ** 2 : 1
}

export function springStep(
  value: number,
  velocity: number,
  target: number,
  dt: number,
  stiffness = 1500,
  damping = 120,
): [number, number] {
  const v =
    (velocity + dt * stiffness * (target - value)) / (1 + dt * damping + dt * dt * stiffness)
  return [value + v * dt, v]
}
