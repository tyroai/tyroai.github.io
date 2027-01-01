import { fetchWaitingOn, type Approver } from "@/features/selfservice/lib/waitingOn"
import { createSessionCache } from "@/lib/sessionCache"
import { useRecordRead } from "./useRecordRead"

const cache = createSessionCache<string, Approver[]>({ name: "waitingOn", ttlMs: 2 * 60_000 })

export const useWaitingOn = (kind: string, id: string) =>
  useRecordRead(cache, fetchWaitingOn, kind, id)
