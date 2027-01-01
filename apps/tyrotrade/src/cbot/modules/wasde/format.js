import { useMemo } from "react"
import { regionKey } from "./model"
import { useLocale } from "@/hooks/useLocale"
import { localeToIntl } from "@/lib/numberLocale"

export const DASH = "—"
const missing = (v) => v === null || v === undefined || Number.isNaN(v)

const UNIT_IDS = {
  "Million Acres": "acres",
  Bushels: "bushelsPerAcre",
  "Million Bushels": "bushels",
  "$/bu": "usdBu",
  "$/s.t.": "usdSt",
  "c/lb": "centLb",
  "Thousand Short Tons": "thousandShortTons",
  "Million Pounds": "millionPounds",
  "Million Metric Tons": "millionMt",
  "1000 Short Tons, Raw Value": "shortTonsRaw",
  "1000 Metric Tons, Actual Weight": "thousandMt",
  "%": "pct",
}

export function useWasdeFormat() {
  const { t, locale } = useLocale()
  return useMemo(() => {
    const intl = localeToIntl(locale)
    const cache = new Map()
    const nf = (d, signed) => {
      const key = `${d}|${signed}`
      if (!cache.has(key)) {
        cache.set(
          key,
          new Intl.NumberFormat(intl, {
            minimumFractionDigits: d,
            maximumFractionDigits: d,
            signDisplay: signed ? "exceptZero" : "auto",
          }),
        )
      }
      return cache.get(key)
    }
    const month = new Intl.DateTimeFormat(intl, { month: "short", year: "2-digit", timeZone: "UTC" })
    const monthFull = new Intl.DateTimeFormat(intl, { month: "long", year: "numeric", timeZone: "UTC" })
    return {
      monthYear: (iso) => month.format(new Date(`${iso}T00:00:00Z`)),
      monthLong: (iso) => monthFull.format(new Date(`${iso}T00:00:00Z`)),
      unitShort: (raw) => (UNIT_IDS[raw] ? t(`cbot.wasde.unitShort.${UNIT_IDS[raw]}`) : raw),
      num: (v, d = 0) => (missing(v) ? DASH : nf(d, false).format(v)),
      signed: (v, d = 0) => (missing(v) ? DASH : nf(d, true).format(v)),
      unit: (raw) => (UNIT_IDS[raw] ? t(`cbot.wasde.unit.${UNIT_IDS[raw]}`) : raw),
      metric: (label, name) => (label ? t(`cbot.wasde.m.${label}`) : name),
      region: (region) => t(`cbot.wasde.region.${regionKey(region)}`, region),
      group: (g) =>
        g.both
          ? t("cbot.wasde.regionBasis", {
              region: t(`cbot.wasde.region.${regionKey(g.region)}`, g.region),
              basis: t(`cbot.wasde.basis.${g.basis}`),
            })
          : t(`cbot.wasde.region.${regionKey(g.region)}`, g.region),
      flag: (flag) => t(`cbot.wasde.flag.${flag === "Est." ? "est" : flag === "Proj." ? "proj" : "actual"}`),
    }
  }, [t, locale])
}
