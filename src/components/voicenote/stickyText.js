import { getDateTimeFormat } from "@/lib/intl-cache"

const DAY = { day: "numeric", month: "short" }

/**
 * Sesli notun yapışkan not metni: ilk satır başlık ("Sesli not · 27 Kas"), altında seçili maddeler
 * (tarihi varsa yanında); madde yoksa notun kendisi.
 */
export function stickyText(items, note, t, locale) {
  const fmt = getDateTimeFormat(locale, DAY)
  const head = `${t("voiceNote.title")} · ${fmt.format(new Date())}`
  const lines = items.map((x) => {
    const due = x.due ? ` — ${fmt.format(new Date(`${x.due}T12:00:00`))}` : ""
    return `• ${x.title.trim()}${due}`
  })
  return [head, ...(lines.length ? lines : [String(note ?? "").trim()])].join("\n")
}
