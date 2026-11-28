import { PERSONAL_STORAGE } from "@/lib/sessionCache"

/**
 * SELF SERVİS'İN SON OKUMASI — sekme deposunda (`sessionStorage`). Sayfa yenilenince ya da
 * uygulama içinde dolaşınca liste ERP'yi beklemeden çizilir; tazeyse (1 saat, `useSelfService`)
 * hiç istek gitmez, "Yenile" taze çeker.
 *
 * Kişisel veri olduğu için sınırlar:
 * - Yalnız sekme deposu: sekme ya da uygulama kapanınca tarayıcı siler; diske kalıcı yazılmaz.
 * - Hesaba bağlı: kayıt hesabın kimliğinin özetini taşır; başka hesapta okunmaz.
 * - Çıkışta silinir (`PERSONAL_STORAGE.selfService`).
 * - Boyut sınırı: çok büyük kayıt yazılmaz (depo dolmasın, açılışta ayrıştırma pahalı olmasın).
 * Tarihler (`Date`) etiketlenerek yazılır ve geri `Date` olur.
 */
const KEY = PERSONAL_STORAGE.selfService.key
const MAX_CHARS = 2_000_000
const DATE = "$tyroDate"

function hash(text: string): string {
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return (h >>> 0).toString(36)
}

function store(): Storage | null {
  try {
    return window.sessionStorage
  } catch {
    return null
  }
}

/** JSON'a yazım: `Date` → `{ $tyroDate: ms }` (`toJSON`'dan önceki asıl değere bakılır). */
export function encode(value: unknown): string {
  return JSON.stringify(value, function replace(this: Record<string, unknown>, key, v) {
    const raw = this[key]
    return raw instanceof Date ? { [DATE]: raw.getTime() } : v
  })
}

export function decode<T>(text: string): T {
  return JSON.parse(text, (_key, v) =>
    v && typeof v === "object" && !Array.isArray(v) && DATE in v && Object.keys(v).length === 1
      ? new Date(v[DATE] as number)
      : v,
  ) as T
}

interface Stored<T> {
  who: string
  at: number
  value: T
}

/** Son okumayı yaz (hesap kimliği, okunduğu an). Yazılamazsa sessiz. */
export function saveSelfService<T>(owner: string, value: T, at: number): void {
  const s = store()
  if (!s || !owner) return
  try {
    const text = encode({ who: hash(owner), at, value } satisfies Stored<T>)
    if (text.length > MAX_CHARS) s.removeItem(KEY)
    else s.setItem(KEY, text)
  } catch {
    // Depo dolu ya da kapalı: bir sonraki açılış ERP'den okur.
  }
}

/** Bu hesabın son okuması ya da null (başka hesap, bozuk kayıt, depo yok). */
export function readSelfService<T>(owner: string): { at: number; value: T } | null {
  const s = store()
  if (!s || !owner) return null
  try {
    const text = s.getItem(KEY)
    if (!text) return null
    const hit = decode<Stored<T>>(text)
    return hit?.who === hash(owner) && Number.isFinite(hit.at)
      ? { at: hit.at, value: hit.value }
      : null
  } catch {
    return null
  }
}
