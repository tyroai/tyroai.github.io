import { PERSONAL_STORAGE } from "@/lib/sessionCache"

/** Dakika cinsinden aralık: [başlangıç, bitiş). */
export type Span = [number, number]

const KEY = PERSONAL_STORAGE.kadranFocusSkip.key

/**
 * Kadranın odak önerisinde "istemiyorum" denen boş aralıklar — yalnız o gün geçerli (ertesi gün
 * takvim başka). Saklanan, önerinin değil boş aralığın kendisi: saat ilerledikçe öneri aynı boşlukta
 * kayar (15:00 → 15:15 …), boşluk aynı kaldıkça bir daha önerilmez.
 */
export function readFocusSkips(day: number): Span[] {
  try {
    const v = JSON.parse(window.localStorage.getItem(KEY) ?? "null")
    return v?.day === day && Array.isArray(v.spans) ? v.spans : []
  } catch {
    return []
  }
}

export function writeFocusSkips(day: number, spans: Span[]): void {
  try {
    if (spans.length) window.localStorage.setItem(KEY, JSON.stringify({ day, spans }))
    else window.localStorage.removeItem(KEY)
  } catch {
    // Depo kapalı: karar yalnız bu açılışta geçerli.
  }
}

/** Boş aralık, "istemiyorum" denen bir aralıkla örtüşüyor mu? */
export const isSkipped = (spans: Span[], start: number, end: number): boolean =>
  spans.some(([s, e]) => start < e && s < end)
