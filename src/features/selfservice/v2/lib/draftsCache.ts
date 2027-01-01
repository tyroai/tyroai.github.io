import { readV2Drafts, type V2Drafts } from "@/features/selfservice/v2/lib/v2Api"
import { V2_DRAFTS_EVENT } from "@/features/selfservice/v2/lib/v2Writer"
import { createSessionCache } from "@/lib/sessionCache"

/**
 * Son okunan taslaklar: sayfaya dönüşte liste ERP'yi beklemeden çizilir, taze okuma arkada gelir
 * (`useV2Drafts`). Kişisel veri: yalnız bellekte, hesap başına, çıkışta silinir.
 *
 * Yazımdan sonra unutulur (`forgetDrafts`): gönderilen ya da silinen taslak dönüşte bir an yeniden
 * görünmesin. Unutma, o sırada süren eski okumayı da geçersiz kılar (`sessionCache` › `clear`).
 */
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

// Sayfa kapalıyken başka yerden (Kadran, sohbet çubuğu) açılan talep de listeyi eskitir.
if (typeof window !== "undefined") window.addEventListener(V2_DRAFTS_EVENT, forgetDrafts)
