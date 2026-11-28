import { fold } from "@/lib/fold"

type Person = { name?: string; address?: string }
type SearchRow = {
  kind: string
  title?: string
  event?: {
    subject?: string
    location?: string
    organizer?: string
    organizerAddress?: string
    attendees?: readonly unknown[]
  }
  task?: { title?: string; note?: string }
  leave?: { typeName?: string; statusName?: string }
  person?: { title?: string; tail?: string }
}
type SearchSection = { key: string; rows: readonly SearchRow[] }

/** Satırın aranan metni: başlık, yer, düzenleyen, katılımcılar, görev notu, izin türü. */
function haystack(r: SearchRow): string {
  const e = r.event
  const people = (e?.attendees ?? []) as Person[]
  return fold(
    [
      r.title,
      e?.subject,
      e?.location,
      e?.organizer,
      e?.organizerAddress,
      ...people.flatMap((p) => [p?.name, p?.address]),
      r.task?.note,
      r.leave?.typeName,
      r.leave?.statusName,
      r.person?.title,
      r.person?.tail,
    ]
      .filter(Boolean)
      .join(" "),
  )
}

/**
 * Aramaya uyan satırlar, gün gün; eşleşmesi olmayan gün düşer. Türkçe duyarsız (`lib/fold`):
 * "gorusme" "Görüşme"yi bulur. Birden çok sözcük: hepsi geçmeli. Öneriler aranmaz (henüz kayıt değil).
 */
export function searchSections<S extends SearchSection>(
  sections: readonly S[],
  query: string,
): (S & { rows: S["rows"][number][] })[] {
  const words = fold(query).split(/\s+/).filter(Boolean)
  if (!words.length) return sections.map((s) => ({ ...s, rows: [...s.rows] }))
  return sections
    .map((s) => ({
      ...s,
      rows: s.rows.filter((r) => {
        if (r.kind === "suggest") return false
        const text = haystack(r)
        return words.every((w) => text.includes(w))
      }),
    }))
    .filter((s) => s.rows.length > 0)
}
