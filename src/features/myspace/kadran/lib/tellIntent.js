import { narrateCalendar } from "@/features/calendar/lib/narrate/calendarIntent"
import { narrate } from "@/lib/narrate/index"
import { leaveWorkdays } from "@/lib/requestForm"

/** "TYRO'ya anlat"ın anlayabildiği işler ve açıldıkları yer (kişinin erişimine göre). */
export const TELL_KINDS = ["leave", "expense", "advance", "meeting", "task"]
const NEED = { leave: "selfService", expense: "selfService", advance: "selfService" }
const needOf = (kind) => NEED[kind] ?? "plan"

/**
 * Self Servis'in ve Takvim'in Anlat'ı tek cümlede (ikisi de cihazda, kurallı Türkçe; yapay zekâ ve
 * ağ yok): para geçen cümle (masraf, avans) Self Servis'in okuyucusundan; izin, toplantı ve görev
 * Takvim'inkinden (izni o da Self Servis'in okuyucusuyla okur). İzinde Self Servis'in sonucu
 * yeğlenir: tarihi yazılmadıysa "tarih varsayıldı" uyarısını o taşır. Kişinin açamadığı iş
 * anlaşılmadı sayılır. Dönüş Anlat'ların biçimi: `{ kind, values, parts, warnings, text, rows?, head? }`.
 */
export function tellIntent(text, { today, now = new Date(), access = {} } = {}) {
  const raw = String(text ?? "").trim()
  if (!raw) return null
  const empty = { kind: null, values: {}, parts: [], warnings: [], text: raw }
  const can = (kind) => Boolean(access[needOf(kind)])
  const ss = can("leave") ? narrate(raw, { today }) : null
  if (ss && (ss.kind === "expense" || ss.kind === "advance")) return ss
  const cal = narrateCalendar(raw, {
    today,
    now,
    target: { day: today, minute: null },
    kinds: { leave: can("leave"), task: can("task") },
  })
  if (cal?.kind === "leave") return ss?.kind === "leave" ? ss : cal
  // Toplantı ya da görev diye okunan cümle, açılamıyorsa izne düşmez ("Pazartesi 10'da toplantı").
  if (cal?.kind) return can(cal.kind) ? cal : empty
  if (ss?.kind === "leave") return ss
  return empty
}

// Formun zorunlu alanlarından cümleden gelebilenler (tarih ve şirket formda varsayılanla dolar).
const NEEDS = {
  advance: ["amount", "destination"],
  expense: ["amount", "category", "note", "firm", "receipt"],
  meeting: ["title"],
}

/**
 * Doğrulama: formun zorunlu alanlarından cümlede OLMAYANLAR (`missing`, kalemlerde birleşik) ve
 * pencerenin kendi uyarıları (`notes`: izin günleri iş günü değil — "yarın" Cumartesi olabilir).
 * Engellemez — form açılınca kendi denetimi sorar; kişi neyin eksik kalacağını önceden görür.
 * Okuyucunun uyarıları (geçmiş tarih, belirsiz tutar) çiplerin altında zaten görünür.
 */
export function tellCheck(result) {
  if (!result?.kind) return { missing: [], notes: [] }
  const v = result.values ?? {}
  const notes =
    result.kind === "leave" && v.start && v.end && leaveWorkdays(v.start, v.end) === 0
      ? ["noWorkday"]
      : []
  const need = NEEDS[result.kind] ?? []
  const filled = (v) => v != null && String(v).trim() !== ""
  const missing =
    result.kind === "expense"
      ? need.filter((k) => !(result.rows ?? []).length || result.rows.some((r) => !filled(r[k])))
      : need.filter((k) => !filled(result.values?.[k]))
  return { missing, notes }
}
