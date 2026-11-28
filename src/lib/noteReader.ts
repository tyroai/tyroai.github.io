/**
 * Sesli not okuyucunun saf parçaları (ajan: TYRO - Note Reader, `docs/integrations/tyro-note-reader.md`):
 * ajana giden mesaj ve gelen cevabın maddelere çevrilmesi. Ajan tek JSON döndürür; yine de başında,
 * sonunda yazı ya da kod çiti olabilir, alanlar eksik ya da biçimsiz gelebilir: güvenilmeyen değer
 * düşer, madde kalır. Tarih kanıtsızsa (`dueEvidence` notta geçmiyorsa) yazılmaz.
 */

export type NoteItem = {
  id: string
  title: string
  due: string | null
  person: string | null
  evidence: string | null
}

export type NoteReading = { items: NoteItem[]; notes: string }

const WEEKDAYS = ["Pazar", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi"]
export const MAX_ITEMS = 20
export const TITLE_MAX = 255
// Ajana giden notun üst sınırı (uzun kayıtta token, yani kredi büyümesin).
export const NOTE_MAX = 6000
// Bundan uzak tarih büyük olasılıkla yanlış okumadır.
const FAR_DAYS = 730

const pad = (n: number) => String(n).padStart(2, "0")
export const dayKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

/** Ajana giden tek mesaj (talimattaki GİRDİ biçimi). */
export function noteMessage(text: string, today: Date, lang: string): string {
  const note = String(text ?? "")
    .trim()
    .slice(0, NOTE_MAX)
  return [
    "GÖREV: not-maddeleri",
    `BUGÜN: ${dayKey(today)} (${WEEKDAYS[today.getDay()]})`,
    `DİL: ${["tr", "en", "ru", "ar"].includes(lang) ? lang : "tr"}`,
    "NOT:",
    note,
  ].join("\n")
}

const str = (v: unknown, max: number): string | null =>
  typeof v === "string" && v.trim() ? v.trim().replace(/\s+/g, " ").slice(0, max) : null

const fold = (s: string) => s.toLocaleLowerCase("tr").replace(/\s+/g, " ").trim()

function dueOf(o: Record<string, unknown>, note: string, today: Date): string | null {
  const due = typeof o.due === "string" ? o.due.trim() : ""
  if (!/^\d{4}-\d{2}-\d{2}$/.test(due)) return null
  const [y, m, d] = due.split("-").map(Number)
  const at = new Date(y, m - 1, d)
  if (at.getMonth() !== m - 1 || at.getDate() !== d) return null
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  const days = Math.round((at.getTime() - start.getTime()) / 86_400_000)
  if (days < 0 || days > FAR_DAYS) return null
  // Kanıt: tarihi çıkardığı söz notta geçmeli (ajan tarih uydurmasın).
  const ev = str(o.dueEvidence, 80)
  if (!ev || !fold(note).includes(fold(ev))) return null
  return due
}

/** Ajanın cevap yazısı → maddeler; JSON hiç okunamazsa null. */
export function parseNoteReply(reply: unknown, note: string, today: Date): NoteReading | null {
  const s = String(reply ?? "")
  const from = s.indexOf("{")
  const to = s.lastIndexOf("}")
  if (from < 0 || to <= from) return null
  let o: unknown
  try {
    o = JSON.parse(s.slice(from, to + 1))
  } catch {
    return null
  }
  if (!o || typeof o !== "object" || !Array.isArray((o as { items?: unknown }).items)) return null
  const raw = (o as { items: unknown[] }).items
  const seen = new Set<string>()
  const items: NoteItem[] = []
  for (const r of raw) {
    if (!r || typeof r !== "object") continue
    const x = r as Record<string, unknown>
    const title = str(x.title, TITLE_MAX)
    if (!title || seen.has(fold(title))) continue
    seen.add(fold(title))
    items.push({
      id: `n${items.length}`,
      title,
      due: dueOf(x, note, today),
      person: str(x.person, 60),
      evidence: str(x.evidence, 160),
    })
    if (items.length >= MAX_ITEMS) break
  }
  return { items, notes: str((o as { notes?: unknown }).notes, 300) ?? "" }
}

/** Okuma olmadıysa ya da madde çıkmadıysa: notun kendisi tek görev (ilk cümle başlık). */
export function wholeNoteItem(note: string): NoteItem {
  const clean = String(note ?? "")
    .trim()
    .replace(/\s+/g, " ")
  const first = clean.split(/(?<=[.!?])\s/)[0] ?? clean
  const title = first.length > 80 ? `${first.slice(0, 79).trimEnd()}…` : first
  return { id: "whole", title, due: null, person: null, evidence: null }
}

/** Görevin notu: dayandığı söz ve notun tamamı (kişi To Do'da bağlamı görsün). */
export function taskNote(item: NoteItem, note: string, label: string): string {
  const full = String(note ?? "").trim()
  const parts = [
    item.evidence && item.evidence !== full ? `“${item.evidence}”` : null,
    `${label}\n${full}`,
  ]
  return parts.filter(Boolean).join("\n\n").slice(0, 2000)
}
