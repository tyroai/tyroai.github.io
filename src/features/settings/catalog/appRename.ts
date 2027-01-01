import { catalogNameKey } from "@/lib/agentName"
import { fetchAuthorizations, fetchRequests, updateAuthorizedApps } from "@/lib/authorizations"
import { adminDv } from "@/lib/tyroService"


type Grant = { id: string; apps: string[] }
type Request = { id: string; app: string }

export type RenameResult = { people: number; requests: number }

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

export const isRename = (from: string | null | undefined, to: string | null | undefined) =>
  Boolean(from && to && catalogNameKey(from) && catalogNameKey(from) !== catalogNameKey(to))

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
