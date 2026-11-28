import { dirOf } from "@/cbot/lib/headline"
import { formatDate } from "@/freight/lib/format"
import { stateRow } from "./cropData"

/**
 * Tablo kurucuları: ekrandaki tablo ile PNG'ye çizilen tablo AYNI nesneden çıkar, rakam iki kez
 * hesaplanmaz. Hücreler biçimli metindir; eksik değer `fmt.pct`/`fmt.pts` içinde "—" olur.
 * `columns[i].sub` yalnız ekranda başlığın altına küçük yazılır. `term` (sütun başlığı ya da
 * satırın ilk hücresi) ekranda terim ipucu olur; PNG'ye girmez.
 */

const text = (label, align, term) => (term ? { label, align, term } : { label, align })

/**
 * ABD geneli karşılaştırma şeridi: bu hafta büyük rakam; geçen hafta, geçen yıl ve 5 yıl ortalamasından
 * puan farkı büyük rakam, karşılaştırılan değer altında. Eksik değer "—" ve "yayınlanmadı" olur, 0 yazılmaz.
 */
export function compareItems(snap, condition, fmt) {
  const { t, pct, pts } = fmt
  const year = Number(snap.period.slice(0, 4))
  const versus = (key, label, diff, ref, caption, term) => ({
    key,
    label,
    term,
    value: diff == null ? "—" : pts(diff),
    dir: dirOf(diff),
    caption: ref == null ? t(condition && key === "avg" ? "cbot.cropProgress.cmp.noAverage" : "cbot.cropProgress.cmp.missing") : caption,
  })
  return [
    {
      key: "now",
      main: true,
      label: t("cbot.cropProgress.col.thisWeek"),
      value: pct(snap.value),
      caption: t("cbot.cropProgress.tip.week", { date: formatDate(snap.period) }),
    },
    versus("prev", t("cbot.cropProgress.cmp.vsLastWeek"), snap.vsPrevious, snap.previous, t("cbot.cropProgress.cmp.lastWeek", { v: pct(snap.previous) })),
    versus("year", t("cbot.cropProgress.cmp.vsLastYear"), snap.vsLastYear, snap.lastYear, t("cbot.cropProgress.cmp.lastYear", { year: year - 1, v: pct(snap.lastYear) })),
    versus(
      "avg",
      t("cbot.cropProgress.cmp.vsAverage"),
      snap.vsAverage,
      snap.average,
      t("cbot.cropProgress.cmp.average", { from: year - 5, to: year - 1, v: pct(snap.average) }),
      "cropAverage",
    ),
  ]
}

/** Haftalık mevsim tablosu, en yeni hafta üstte. */
export function seasonTable(rows, year, fmt) {
  const { t, pct } = fmt
  return {
    columns: [
      text(t("cbot.cropProgress.col.weekEnding"), "left", "cropWeekEnding"),
      text(String(year), "right"),
      text(String(year - 1), "right"),
      text(t("cbot.cropProgress.legend.average", { from: year - 5, to: year - 1 }), "right", "cropAverage"),
    ],
    rows: rows
      .filter((r) => r.thisYear != null || r.lastYear != null || r.average != null)
      .reverse()
      .map((r) => ({ key: r.period, cells: [formatDate(r.period), pct(r.thisYear), pct(r.lastYear), pct(r.average)] })),
  }
}

const CATEGORY_KEYS = ["vp", "p", "f", "g", "e"]

/** Son raporun eyalet tablosu: ulusal satır üstte, eyaletler raporun sırasıyla. */
export function stateTable(table, fmt) {
  const { t, pct } = fmt
  const condition = table.stage === "condition"
  const nat = table.national
  const states = table.states.map(stateRow)
  const head = text(t("cbot.cropProgress.col.state"), "left")
  const cats = (r) => CATEGORY_KEYS.map((_, i) => pct(r.categories?.[i]))

  const columns = condition
    ? [
        head,
        text(t("cbot.cropProgress.row.goodExcellent"), "right", "cropGoodExcellent"),
        text(t("cbot.cropProgress.col.lastWeek"), "right"),
        ...CATEGORY_KEYS.map((k) => text(t(`cbot.cropProgress.cat.${k}`), "right")),
      ]
    : [
        head,
        text(t("cbot.cropProgress.col.thisWeek"), "right"),
        text(t("cbot.cropProgress.col.lastWeek"), "right"),
        text(t("cbot.cropProgress.col.lastYear"), "right"),
        text(t("cbot.cropProgress.col.average"), "right", "cropAverage"),
      ]

  const cells = (r) =>
    condition ? [pct(r.value), pct(r.previous), ...cats(r)] : [pct(r.value), pct(r.previous), pct(r.lastYear), pct(r.average)]

  const rows = states.map((r) => ({ key: r.name, cells: [r.name, ...cells(r)] }))
  if (nat) {
    const label = t("cbot.cropProgress.row.national", { n: table.coverage?.states ?? states.length })
    rows.unshift({ key: "__national", bold: true, term: "cropCoverage", cells: [label, ...cells({ ...nat, categories: nat.categories })] })
  }
  return { columns, rows }
}

/** PNG tablosu: başlık altı yazıları etikete katılır. */
export function pngTable(built) {
  return {
    columns: built.columns.map((c) => ({ label: c.sub ? `${c.label} ${c.sub}` : c.label, align: c.align })),
    rows: built.rows.map((r) => r.cells),
  }
}

/** PNG altındaki kaynak satırı; tabloda "—" varsa ne demek olduğu da yazılır (resim tek başına okunur). */
export function pngSource(built, source, t) {
  const dash = built.rows.some((r) => r.cells.includes("—"))
  return dash ? `${source} · ${t("cbot.cropProgress.png.missing")}` : source
}
