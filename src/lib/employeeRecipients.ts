/**
 * Form postasının alıcıları yalnız şirket çalışanları: yazışma geçmişinden (`useRecentPeople`)
 * gelen dış adresler, bültenler ve ortak kutular öneride çıkmaz. Ölçüt şirket rehberi
 * (`lib/companyDirectory`: açık hesap, üye, konuk değil); rehber henüz yoksa ya da okunamadıysa
 * kişinin kendi alan adı (yedek).
 */

export type Recipient = { name: string; address: string; upn?: string }

const low = (v: unknown) =>
  String(v ?? "")
    .trim()
    .toLowerCase()

export const domainOf = (address: unknown) => low(address).split("@")[1] ?? ""

/** Rehberdeki her kişinin posta ve giriş adresi (küçük harf); rehber yoksa `null`. */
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

/** Kişi çalışan mı: rehber varsa rehberde, yoksa alan adı şirketin. */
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
