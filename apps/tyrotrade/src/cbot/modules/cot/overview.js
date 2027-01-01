import { buildSnapshot, seriesFor } from "./logic"

export const OVERVIEW_SECTIONS = [
  { id: "grains", codes: ["002602", "001602", "001612", "001626", "005602", "007601", "026603"] },
  { id: "softs", codes: ["080732"] },
]

const group = (id) => [
  { key: `${id}.net`, group: id, sub: "net", kind: "num", value: (r) => r.groups[id]?.net },
  { key: `${id}.change`, group: id, sub: "change", kind: "change", value: (r) => r.groups[id]?.change },
]
export const OVERVIEW_COLUMNS = [
  ...group("prod"),
  ...group("swap"),
  ...group("mm"),
  { key: "mm.recHigh", group: "mm", sub: "recHigh", kind: "num", value: (r) => r.record?.[0] },
  { key: "mm.recLow", group: "mm", sub: "recLow", kind: "num", value: (r) => r.record?.[2] },
  ...group("other"),
  { key: "oi.value", group: "oi", sub: "oi", kind: "num", value: (r) => r.oi?.value },
  { key: "oi.change", group: "oi", sub: "change", kind: "change", value: (r) => r.oi?.change },
]

function contractRow(data, basis, code) {
  const snap = buildSnapshot(seriesFor(data, basis, code))
  if (!snap) return null
  return {
    code,
    period: snap.period,
    prevPeriod: snap.prevPeriod,
    oi: snap.oi,
    groups: Object.fromEntries(snap.groups.map((g) => [g.id, g])),
    record: data.bases[basis].records?.[code]?.mm ?? null,
    recordFrom: data.bases[basis].records?.[code]?.from ?? null,
  }
}

export function overviewSections(data, basis) {
  if (!data?.bases?.[basis]) return []
  return OVERVIEW_SECTIONS.map((s) => ({
    id: s.id,
    rows: s.codes.map((code) => contractRow(data, basis, code)).filter(Boolean),
  })).filter((s) => s.rows.length > 0)
}

export function overviewPeriod(sections) {
  const rows = sections.flatMap((s) => s.rows)
  const latest = rows.reduce((a, r) => (!a || r.period > a.period ? r : a), null)
  return latest ? { from: latest.prevPeriod, to: latest.period } : null
}

export const recordsFrom = (sections) =>
  sections.flatMap((s) => s.rows.map((r) => r.recordFrom)).filter(Boolean).sort()[0] ?? null

export function buildOverviewTable(sections, fmt, t) {
  const columns = [
    { key: "contract", label: t("cbot.cot.ov.contract") },
    ...OVERVIEW_COLUMNS.map((c) => ({
      ...c,
      head: t(`cbot.cot.ov.sub.${c.sub}`),
      label: `${t(`cbot.cot.ov.group.${c.group}`)} · ${t(`cbot.cot.ov.sub.${c.sub}`)}`,
      align: "right",
    })),
  ]
  const rows = []
  const meta = []
  for (const s of sections) {
    rows.push([t(`cbot.cot.ov.section.${s.id}`), ...OVERVIEW_COLUMNS.map(() => "")])
    meta.push({ section: s.id })
    for (const r of s.rows) {
      rows.push([
        t(`cbot.cot.ov.row.${r.code}`),
        ...OVERVIEW_COLUMNS.map((c) => (c.kind === "change" ? fmt.signed(c.value(r)) : fmt.int(c.value(r)))),
      ])
      meta.push({ code: r.code })
    }
  }
  return { columns, rows, meta }
}

