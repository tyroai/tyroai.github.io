import { hhmm } from "./dayModel"

/** Süre: "40 dk", "1 sa", "1 sa 20 dk" (dört dilde kısaltmalar sözlükte). */
export function durText(t, minutes) {
  const m = Math.max(0, Math.round(minutes))
  if (m < 60) return t("kadran.dur.min", { n: m })
  const h = Math.floor(m / 60)
  const r = m % 60
  return r ? t("kadran.dur.hm", { h, m: r }) : t("kadran.dur.h", { h })
}

/** Yarının ilk toplantısı (kendi takvimin, tüm gün ve reddedilenler hariç). */
/** Bir sonraki iş günü (Cuma ve hafta sonu → Pazartesi), gece yarısında. */
export function workdayAhead(day) {
  const d = new Date(day)
  d.setHours(0, 0, 0, 0)
  do d.setDate(d.getDate() + 1)
  while (d.getDay() === 0 || d.getDay() === 6)
  return d
}

/** `target` günün toplantıları (sıralı); yoksa `null`. `tomorrowFirst`in herhangi bir gün için olanı. */
export function firstOn(events, target) {
  if (!events) return null
  const from = new Date(target)
  from.setHours(0, 0, 0, 0)
  const to = new Date(from)
  to.setDate(to.getDate() + 1)
  const list = events.filter(
    (e) =>
      !e.owner && !e.isAllDay && e.myResponse !== "declined" && e.start >= from && e.start < to,
  )
  return list.length ? list.slice().sort((a, b) => a.start - b.start) : null
}

/** `target` güne teslimli görevler (önemli önce). */
export function tasksOn(tasks, target) {
  const d = new Date(target)
  d.setDate(d.getDate() - 1)
  return tomorrowTasks(tasks, d)
}

export function tomorrowFirst(events, day) {
  if (!events) return null
  const from = new Date(day)
  from.setDate(from.getDate() + 1)
  from.setHours(0, 0, 0, 0)
  const to = new Date(from)
  to.setDate(to.getDate() + 1)
  const list = events.filter(
    (e) =>
      !e.owner && !e.isAllDay && e.myResponse !== "declined" && e.start >= from && e.start < to,
  )
  return list.length ? list.slice().sort((a, b) => a.start - b.start) : null
}

/**
 * Yarına teslimli açık To Do görevleri (gün bitince "Yarın" listesinde toplantıların yanında): önemli
 * olan önce, sonra başlık sırası. Görev yoksa boş dizi.
 */
export function tomorrowTasks(tasks, day) {
  if (!tasks?.length) return []
  const d = new Date(day)
  d.setDate(d.getDate() + 1)
  const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
  return tasks
    .filter((x) => !x.done && x.dueKey === key)
    .sort(
      (a, b) =>
        (b.importance === "high") - (a.importance === "high") ||
        String(a.title).localeCompare(String(b.title), "tr"),
    )
}

export const clock = (d) => hhmm(d.getHours() * 60 + d.getMinutes())

/**
 * Özet cümlesindeki ad (ürün sahibi: uzun toplantı adı özeti kalabalıklaştırıyor): "Hk." gibi ekler
 * ve sondaki nokta düşer, en çok 26 harf. Tam ad aşağıdaki satırda ve kapsülde durur.
 */
export const LEAD_MAX = 26
export const leadTitle = (title) =>
  shortTitle(
    String(title ?? "")
      .replace(/\s+(hk|hakkında)\.?\s*$/i, "")
      .replace(/[\s.]+$/, ""),
    LEAD_MAX,
  )

/**
 * Cümlede işin kısa adı: " · " sonrası (yer, ekip) düşer, uzunsa kelime ortasında değil "…" ile
 * kesilir. Satırlarda, kapsülde ve ipucunda ad tam kalır (orada satır sonu kısaltır).
 */
export function shortTitle(title, max = 42) {
  const head = String(title ?? "")
    .split(" · ")[0]
    .trim()
  if (head.length <= max) return head
  const cut = head.slice(0, max - 1)
  const space = cut.lastIndexOf(" ")
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).trimEnd()}…`
}
