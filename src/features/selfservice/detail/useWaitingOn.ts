import { fetchWaitingOn, type Approver } from "@/features/selfservice/lib/waitingOn"
import { createSessionCache } from "@/lib/sessionCache"
import { useRecordRead } from "./useRecordRead"

// Kayıt → onaycılar (ad ve adres): yalnız bellekte, çıkışta düşer.
const cache = createSessionCache<string, Approver[]>({ name: "waitingOn", ttlMs: 2 * 60_000 })

/** Açık kaydın onayı şu an kimde; pencere açılınca okunur, iki dakika bellekte. */
export const useWaitingOn = (kind: string, id: string) =>
  useRecordRead(cache, fetchWaitingOn, kind, id)
