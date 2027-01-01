import { catalogNameKey } from "@/lib/agentName"
import { fetchAuthorizations, fetchRequests, updateAuthorizedApps } from "@/lib/authorizations"
import { adminDv } from "@/lib/tyroService"

/**
 * Yetki ve talep satırları uygulamayı ADIYLA tutar (`tyro_apps`, `tyro_requestedapp`). Katalogda
 * ad değişince eski ad "katalogda olmayan" kalır ve kişiler yeni adı açamaz; bu yüzden ad
 * değişikliği satırlara da yazılır. Eşleşme her yerde `catalogNameKey` (eski yazılışlar dahil).
 */

type Grant = { id: string; apps: string[] }
type Request = { id: string; app: string }

export type RenameResult = { people: number; requests: number }

/** Kişinin listesinde eski adı yenisiyle değiştirir; ikisi de varsa tek kalır. Eşleşme yoksa `null`. */
export function renameInApps(apps: readonly string[], from: string, to: string): string[] | null {
  const fromKey = catalogNameKey(from)
  const toKey = catalogNameKey(to)
  if (!fromKey || !toKey || fromKey === toKey) return null
  if (!apps.some((a) => catalogNameKey(a) === fromKey)) return null
  const out: string[] = []
  const seen = new Set<string>()
  for (const app of apps) {
    const next = catalogNameKey(app) === fromKey ? to : app
    const key = catalogNameKey(next)
    if (seen.has(key)) continue
    seen.add(key)
    out.push(next)
  }
  return out
}

/** Ad gerçekten başka bir uygulamayı mı gösteriyor (büyük/küçük harf ya da boşluk değişimi değil). */
export const isRename = (from: string | null | undefined, to: string | null | undefined) =>
  Boolean(from && to && catalogNameKey(from) && catalogNameKey(from) !== catalogNameKey(to))

/**
 * Eski adı taşıyan her yetki satırını ve talebi yeni ada geçirir. Sırayla yazar (Dataverse'i
 * yormamak için); yarıda düşerse yeniden çağrılabilir: taşınmış satır bir daha eşleşmez.
 */
export async function moveAppGrants(from: string, to: string): Promise<RenameResult> {
  const fromKey = catalogNameKey(from)
  const grants: Grant[] = await fetchAuthorizations()
  let people = 0
  for (const row of grants) {
    const next = renameInApps(row.apps, from, to)
    if (!next) continue
    await updateAuthorizedApps(row.id, next)
    people += 1
  }
  const requests: Request[] = await fetchRequests()
  let moved = 0
  for (const req of requests) {
    if (catalogNameKey(req.app) !== fromKey) continue
    await adminDv(`/tyro_requestapps(${req.id})`, {
      method: "PATCH",
      body: JSON.stringify({ tyro_requestedapp: to }),
    })
    moved += 1
  }
  return { people, requests: moved }
}
