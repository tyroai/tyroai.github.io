import { onSessionClear } from "@/lib/sessionCache"
import { readAssigned } from "./api"
import { awaitsMe } from "./model"
import type { Approval } from "./types"

/**
 * Onaylarım'ın tek listesi: sayfa, kenar çubuğunun rozeti, bildirim çanı ve Kadran aynı listeyi
 * okur. Self Servis'in düzeni (`hooks/useSelfService`): son okunan liste bellekte durur, girişte
 * hemen görünür; 15 dakikadan eskiyse arkada sessizce yenilenir. Yenile belleği atlar.
 * - Okuma düşerse eldeki liste kalır (yavaş ERP yüzünden kişi listesini kaybetmez); ilk okuma
 *   düşerse `failed`.
 * - Uçuştaki okuma paylaşılır; zamanlayıcı yok, okuma yalnız bir yüzey açılınca ya da sekmeye
 *   dönünce olur.
 * - Liste kişisel veri: yalnız bellekte, çıkışta silinir.
 */

export const LIST_TTL_MS = 15 * 60_000

export type ApprovalsSnap = {
  /** Okunmuş liste; hiç okunmadıysa null. */
  items: readonly Approval[] | null
  /** Son başarılı okumanın anı (ms); 0 = hiç. */
  at: number
  /** Okuma sürüyor. */
  loading: boolean
  /** Son okuma düştü (liste varsa eldeki gösterilir). */
  failed: boolean
}

const EMPTY: ApprovalsSnap = Object.freeze({ items: null, at: 0, loading: false, failed: false })
let snap: ApprovalsSnap = EMPTY
let inflight: Promise<boolean> | null = null
// Çıkışta ya da temizlikte uçuştaki okumanın sonucu yazılmasın.
let epoch = 0
const listeners = new Set<() => void>()

function put(next: Partial<ApprovalsSnap>): void {
  snap = { ...snap, ...next }
  for (const fn of listeners) fn()
}

export function getApprovalsSnap(): ApprovalsSnap {
  return snap
}

export function subscribeApprovals(fn: () => void): () => void {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}

/** Onayına düşen iş sayısı (kişiye geri dönenler sayılmaz). */
export function pendingOf(s: ApprovalsSnap = snap): number {
  return s.items ? s.items.filter(awaitsMe).length : 0
}

export function isApprovalsFresh(now = Date.now()): boolean {
  return snap.items != null && snap.at > 0 && now - snap.at < LIST_TTL_MS
}

type LoadOptions = {
  /** Yenile: bellek taze olsa da okur. */
  force?: boolean
  read?: () => Promise<Approval[]>
  now?: number
}

/**
 * Listeyi okur ve yazar. Tazeyse (ve `force` yoksa) istek atmaz; okuma sürüyorsa onu paylaşır.
 * Söz okumanın başarısını döndürür (Yenile düğmesi düşen denemede ✓ göstermez).
 */
export function loadApprovals({
  force = false,
  read = readAssigned,
  now = Date.now(),
}: LoadOptions = {}): Promise<boolean> {
  if (!force && isApprovalsFresh(now)) return Promise.resolve(true)
  if (inflight) return inflight
  const mine = epoch
  put({ loading: true })
  inflight = read()
    .then(
      (items) => {
        if (mine !== epoch) return false
        put({ items, at: now, loading: false, failed: false })
        return true
      },
      () => {
        if (mine !== epoch) return false
        put({ loading: false, failed: true })
        return false
      },
    )
    .finally(() => {
      if (mine === epoch) inflight = null
    })
  return inflight
}

/** İşlenen görevleri listeden düşürür (her yüzeyden birlikte); okuma anı değişmez. */
export function dropApprovals(ids: readonly string[]): void {
  if (!snap.items || !ids.length) return
  const gone = new Set(ids)
  const items = snap.items.filter((i) => !gone.has(i.id))
  if (items.length !== snap.items.length) put({ items })
}

export function clearApprovals(): void {
  epoch += 1
  inflight = null
  snap = EMPTY
  for (const fn of listeners) fn()
}

onSessionClear(clearApprovals)
