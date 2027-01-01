
export type Recipient = { name: string; address: string; upn?: string }

const low = (v: unknown) =>
  String(v ?? "")
    .trim()
    .toLowerCase()

export const domainOf = (address: unknown) => low(address).split("@")[1] ?? ""

export function employeeKeys(
  people: ReadonlyArray<{ address?: string; upn?: string }> | null | undefined,
): Set<string> | null {
  if (!people?.length) return null
  const keys = new Set<string>()
  for (const p of people) {
    if (p.address) keys.add(low(p.address))
    if (p.upn) keys.add(low(p.upn))
  }
  return keys
}

export function isEmployee(
  p: { address?: string; upn?: string },
  keys: Set<string> | null,
  domains: ReadonlySet<string>,
): boolean {
  const a = low(p.address)
  if (!a.includes("@")) return false
  if (keys) return keys.has(a) || (Boolean(p.upn) && keys.has(low(p.upn)))
  return domains.has(domainOf(a))
}

export function onlyEmployees<T extends { address?: string; upn?: string }>(
  list: readonly T[],
  keys: Set<string> | null,
  domains: ReadonlySet<string>,
): T[] {
  return list.filter((p) => isEmployee(p, keys, domains))
}
