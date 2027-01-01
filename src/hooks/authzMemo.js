import { onSessionClear } from "@/lib/sessionCache"

/**
 * Yetki okumalarının kısa belleği — her biri `/api/tyro` (yönetilen fonksiyon) çağrısı. Güvenlik
 * sayfası her girişte iki, Çözümler ve Profil › Erişim her açılışta bir, telefonda kenar çubuğu her
 * açılışta bir çağrı atıyordu. Süreler kısa: yönetim ekranı yine güncel kalır, Yenile ve her yazma
 * belleği atlar. Çıkışta silinir.
 */
export const AUTHZ_MEMO = Object.freeze({
  /** Güvenlik sayfasının iki listesi. */
  admin: 5 * 60_000,
  /** Kişinin açık yetki talepleri (kilitli kartlar). */
  mine: 10 * 60_000,
  /** Kenar çubuğundaki bekleyen talep sayısı. */
  count: 60_000,
  /** Kendi yetki satırı okunamadı: Dataverse düşükken her açılış yeniden sormasın. */
  rowFail: 90_000,
})

const memo = new Map() // ad → { key, at, value }

export function recall(name, key, ms) {
  const m = memo.get(name)
  return m && m.key === key && Date.now() - m.at < ms ? m.value : undefined
}

export function remember(name, key, value) {
  memo.set(name, { key, at: Date.now(), value })
}

export function forget(name) {
  memo.delete(name)
}

onSessionClear(function clearAuthzMemo() {
  memo.clear()
})
