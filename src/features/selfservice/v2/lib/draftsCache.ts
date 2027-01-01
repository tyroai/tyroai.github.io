import { readV2Drafts, type V2Drafts } from "@/features/selfservice/v2/lib/v2Api"
import { V2_DRAFTS_EVENT } from "@/features/selfservice/v2/lib/v2Writer"
import { createSessionCache } from "@/lib/sessionCache"

const cache = createSessionCache<string, V2Drafts>({
  ttlMs: 60 * 60 * 1000,
  maxEntries: 1,
  name: "selfServiceV2Drafts",
})

export const lastDrafts = (owner: string | null): V2Drafts | null =>
  (owner && cache.get(owner)) || null

export function readDrafts(owner: string | null): Promise<V2Drafts> {
  if (!owner) return readV2Drafts()
  return cache.dedupe(owner, (commit) =>
    readV2Drafts().then((data) => {
      commit(data)
      return data
    }),
  )
}

export const forgetDrafts = () => cache.clear()

if (typeof window !== "undefined") window.addEventListener(V2_DRAFTS_EVENT, forgetDrafts)
