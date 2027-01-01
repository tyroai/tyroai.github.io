// Sayı, süre ve ad yazımı; metinlerin kendisi sözlükte (`tibotReport.*`).
import { deptOf, ERROR_KEYS, TOPIC_KEYS, type ReportDoc } from "./doc"
import type { Pick } from "./insights"
import { dimensionOf, SPEED_KEYS, type Where } from "./filters"
import type { Metric } from "./stats"
import type { Verdict } from "./verdict"
import { dateOf, isDays, monthDate, type Period } from "./period"

type T = (key: string, vars?: Record<string, string | number>) => string

const TAGS: Record<string, string> = { tr: "tr-TR", en: "en-GB", ru: "ru-RU", ar: "ar" }

/** Ticket ekip adları iki dilli: "Sistem Destek / System Support". Son parça İngilizce. */
export function teamName(raw: string, locale: string): string {
  const parts = raw.split(" / ")
  const name =
    parts.length < 2 ? raw : locale === "tr" ? parts.slice(0, -1).join(" / ") : parts.at(-1)!
  return name.replaceAll("_", " ")
}

export function wordsFor(locale: string, t: T) {
  const tag = TAGS[locale] ?? "en-GB"
  // Arapçada da Batı rakamları: uygulamanın öteki sayılarıyla aynı.
  const format = (o: Intl.NumberFormatOptions) =>
    new Intl.NumberFormat(tag, { numberingSystem: "latn", ...o })
  const whole = format({ maximumFractionDigits: 0 })
  const one = format({ maximumFractionDigits: 1 })
  const percent = format({ style: "percent", maximumFractionDigits: 0 })
  // Memnuniyet yüzde yüze çok yakın: tama yuvarlanınca olumsuz oylar görünmez olur.
  const fine = format({ style: "percent", maximumFractionDigits: 2 })
  const month = (style: "short" | "long" | "numeric") =>
    new Intl.DateTimeFormat(tag, { month: style, timeZone: "UTC", numberingSystem: "latn" })
  // Arapçada kısa ay adı yok (tam adı yazılır, çubukların altında üst üste biner): ay numarası.
  const short = month(locale === "ar" ? "numeric" : "short")
  const long = month("long")

  const full = new Intl.DateTimeFormat(tag, {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
    numberingSystem: "latn",
  })

  const brief = new Intl.DateTimeFormat(tag, {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
    numberingSystem: "latn",
  })
  const places = new Intl.DisplayNames(tag, { type: "region" })

  /** Haftanın günü, pazartesi 0. */
  const dayNames = new Intl.DateTimeFormat(tag, { weekday: "long", timeZone: "UTC" })
  const weekday = (d: number) => dayNames.format(new Date(Date.UTC(2024, 0, 1 + d)))
  const ratio = (n: number) => one.format(n)
  const num = (n: number) => whole.format(n)
  const pct = (n: number) => percent.format(n)
  const exact = (n: number) => fine.format(n)
  const hours = (h: number | null) => {
    if (h == null) return "—"
    if (h < 1) return t("tibotReport.unit.min", { n: whole.format(Math.max(1, h * 60)) })
    if (h < 48) return t("tibotReport.unit.hour", { n: one.format(h) })
    return t("tibotReport.unit.day", { n: one.format(h / 24) })
  }
  const monthName = (base: string, m: number, style: "short" | "long" = "short") => {
    const d = monthDate(base, m)
    return style === "short" ? short.format(d) : `${long.format(d)} ${d.getUTCFullYear()}`
  }
  const periodName = (base: string, p: Period) => {
    if (isDays(p)) return full.formatRange(dateOf(base, p.from), dateOf(base, p.to))
    const end = monthDate(base, p.end)
    if (p.span === 1) return `${long.format(end)} ${end.getUTCFullYear()}`
    const start = monthDate(base, p.end - p.span + 1)
    const years = start.getUTCFullYear() === end.getUTCFullYear()
    return `${long.format(start)}${years ? "" : ` ${start.getUTCFullYear()}`} – ${long.format(end)} ${end.getUTCFullYear()}`
  }
  const day = (base: string, d: number) => full.format(dateOf(base, d))
  const shortDay = (base: string, d: number) => brief.format(dateOf(base, d))
  const year = (d: Date) => String(d.getUTCFullYear())
  /** Bir ölçünün değeri kendi biriminde. */
  const metric = (key: Metric, v: number | null) => {
    if (v == null) return "—"
    if (key === "speed") return hours(v)
    if (key === "demand" || key === "backlog") return num(v)
    return key === "happy" ? exact(v) : pct(v)
  }
  const nameOf = (doc: ReportDoc, pick: Pick): string => {
    if (pick.kind === "set" || pick.kind === "list") return pick.label
    if (pick.kind === "metric") return t(`tibotReport.metric.${pick.id}`)
    if (pick.kind === "topic") return t(`tibotReport.topic.${TOPIC_KEYS[pick.id]}`)
    if (pick.kind === "error") return t(`tibotReport.progress.${ERROR_KEYS[pick.id]}`)
    const raw = doc.names[pick.kind][pick.id]
    if (!raw) return t(pick.kind === "form" ? "tibotReport.noForm" : "tibotReport.unknown")
    if (pick.kind === "dept") return deptOf(raw).name || t("tibotReport.noDept")
    if (pick.kind === "country") return places.of(raw) ?? raw
    return pick.kind === "team" || pick.kind === "service" ? teamName(raw, locale) : raw
  }
  /** Departmanın bağlı olduğu yer; öteki kalemlerde boş. */
  const underOf = (doc: ReportDoc, pick: Pick): string =>
    pick.kind === "dept" ? deptOf(doc.names.dept[pick.id] ?? "").under : ""
  /** Tek satırlık yazıda ad, yeri ayraçta: "Finance (TYRO Foods)". */
  const fullName = (doc: ReportDoc, pick: Pick): string => {
    const under = underOf(doc, pick)
    return under ? `${nameOf(doc, pick)} (${under})` : nameOf(doc, pick)
  }
  /** Bir koşulun yazısı: [ne, değeri]. Çok değerli koşulda ilk ikisi ve kaç tane daha. */
  const conditionOf = (doc: ReportDoc, key: keyof Where, where: Where): [string, string] => {
    if (key === "mark" || key === "status") {
      const values = ([] as string[]).concat(where[key] ?? [])
      return [t(`tibotReport.${key}`), values.map((v) => t(`tibotReport.${key}.${v}`)).join(", ")]
    }
    const ids = ([] as number[]).concat((where[key] as number | number[]) ?? [])
    const dim = dimensionOf(key)
    const name = (id: number) =>
      dim
        ? fullName(doc, { kind: dim, id })
        : key === "weekday"
          ? weekday(id)
          : t(`tibotReport.speed.${SPEED_KEYS[id]}`)
    const more = ids.length > 2 ? ` +${ids.length - 2}` : ""
    return [
      t(
        dim
          ? `tibotReport.dim.${dim}`
          : key === "weekday"
            ? "tibotReport.day"
            : "tibotReport.metric.speed",
      ),
      ids.slice(0, 2).map(name).join(", ") + more,
    ]
  }
  /** Talebin günü; bu yıldan değilse yılıyla. */
  const dayOf = (doc: ReportDoc, day: number) => {
    const at = dateOf(doc.base, day)
    const old = year(at) !== year(dateOf(doc.base, doc.today))
    return shortDay(doc.base, day) + (old ? ` ${year(at)}` : "")
  }
  /** Dönemin cümlesi: [talep, gösterge]. */
  const verdict = ({ demand, by, figure }: Verdict): [string, string] => [
    t(`tibotReport.verdict.${demand}`, { p: pct(by) }),
    figure
      ? t(`tibotReport.verdict.${figure.tone}`, {
          m: t(`tibotReport.metric.${figure.key}`).toLocaleLowerCase(tag),
          a: metric(figure.key, figure.before),
          b: metric(figure.key, figure.now),
        })
      : "",
  ]
  return {
    num,
    year,
    verdict,
    dayOf,
    conditionOf,
    pct,
    exact,
    hours,
    monthName,
    periodName,
    day,
    shortDay,
    weekday,
    ratio,
    metric,
    nameOf,
    underOf,
    fullName,
  }
}

export type Words = ReturnType<typeof wordsFor>
