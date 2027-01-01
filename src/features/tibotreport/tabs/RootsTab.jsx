import { useMemo } from "react"
import { useReport } from "../ReportContext"
import { Section } from "../Section"
import { crewOf, errorsOf, trendTone } from "../lib/breakdown"
import { gapsOf, spikesOf } from "../lib/signals"
import { Evidence } from "./roots/Evidence"
import { GuidePanel } from "./roots/GuidePanel"
import { SpikeTiles, TrendTiles } from "./roots/Tiles"

const SPIKES = 3

/** Kök Neden: ne yapmalı (adımlar), nerede yoğun (kanıt), takip edilenler ve bu haftanın ani artışları. */
export function RootsTab({ model }) {
  const { t, doc, words } = useReport()
  const { all, rows, previous, stat, months, plain } = model
  const data = useMemo(() => {
    const crew = crewOf(doc, all, rows, previous)
    return {
      crew: crew.months.some(Boolean) ? crew : null,
      errors: errorsOf(doc, all, rows, previous),
      spikes: spikesOf(doc, all, plain).slice(0, SPIKES),
      gaps: gapsOf(doc, rows, all),
    }
  }, [doc, all, rows, previous, plain])
  const tracked = [...(data.crew ? [data.crew] : []), ...data.errors]
  const better = tracked.filter((x) => trendTone(x) === "good").length
  const counts = { n: words.num(better), m: words.num(tracked.length) }
  return (
    <>
      <Section
        title={t("tibotReport.roots.title")}
        note={t("tibotReport.roots.note")}
        value={stat.repeat ?? 0}
      >
        <GuidePanel advice={model.roots.advice} />
      </Section>
      <Section
        title={t("tibotReport.evidence.title")}
        note={t("tibotReport.evidence.note")}
        value={model.roots.reach}
      >
        <Evidence roots={model.roots} gaps={data.gaps} />
      </Section>
      {tracked.length > 0 && (
        <Section
          title={t("tibotReport.watch.title")}
          note={previous ? t("tibotReport.watch.note", counts) : t("tibotReport.watch.plain")}
          value={previous ? better / tracked.length : 0}
          tone="good"
          text={previous ? `${counts.n}/${counts.m}` : counts.m}
        >
          <TrendTiles crew={data.crew} errors={data.errors} months={months} />
        </Section>
      )}
      <Section
        title={t("tibotReport.spikes.title")}
        note={t("tibotReport.spikes.note")}
        value={data.spikes.length ? 1 : 0}
        tone="watch"
        text={words.num(data.spikes.length)}
      >
        <SpikeTiles spikes={data.spikes} />
      </Section>
    </>
  )
}
