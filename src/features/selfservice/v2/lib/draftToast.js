import { describe } from "../../recordText"

export function draftToast(record, done, t, locale) {
  const d = describe(record, t, locale)
  const kind = record.draft?.kind ?? record.kind
  const title = t(`selfService.v2.${done}.${kind}`, { number: record.number ?? "" })
  const sub = String(d.sub ?? "")
    .split(" · ")
    .filter((p) => p && p !== "—" && p !== record.number)
  const name = record.draft?.source?.title
  const parts = [name, d.title, d.value !== "—" && d.value, ...sub].filter(Boolean)
  return { title, description: [...new Set(parts)].join(" · ") }
}
