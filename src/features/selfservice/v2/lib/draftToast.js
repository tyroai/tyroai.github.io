import { describe } from "../../recordText"

/**
 * Taslak silinince ya da onaya gidince çıkan bildirimin metni: başlıkta ne olduğu ve numarası
 * ("Masraf MS-12 silindi"), altta hangisi olduğu (başlık, kategori, tutar, tarih, kalem sayısı).
 * `done`: "deleted" | "submitted".
 */
export function draftToast(record, done, t, locale) {
  const d = describe(record, t, locale)
  const kind = record.draft?.kind ?? record.kind
  const title = t(`selfService.v2.${done}.${kind}`, { number: record.number ?? "" })
  // Numara başlıkta: alt satırda yinelenmesin.
  const sub = String(d.sub ?? "")
    .split(" · ")
    .filter((p) => p && p !== "—" && p !== record.number)
  const name = record.draft?.source?.title
  const parts = [name, d.title, d.value !== "—" && d.value, ...sub].filter(Boolean)
  return { title, description: [...new Set(parts)].join(" · ") }
}
