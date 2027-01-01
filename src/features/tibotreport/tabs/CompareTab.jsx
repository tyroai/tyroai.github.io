import { useMemo } from "react"
import { Delta } from "../Delta"
import { RaceChart } from "../RaceChart"
import { useReport } from "../ReportContext"
import { Card, Section } from "../Section"
import { SignalList } from "../SignalList"
import { WeekBars } from "../WeekBars"
import { periodOfDays } from "../lib/period"
import { moversOf, pacesOf, weeksOf } from "../lib/signals"
import { VersusBar } from "../tools/VersusBar"

/** Seçili dönem öncekiyle yan yana: toplam, haftalar, göstergeler; sonra ne artmış, ne yavaşlamış. */
export function CompareTab({ model, period, onPeriod }) {
  const { t, doc, words, open } = useReport()
  const { rows, previous, comparison, range, stat, before, figures } = model
  const weeks = useMemo(() => weeksOf(doc, model.all), [doc, model.all])
  const signals = useMemo(
    () =>
      previous && {
        ...moversOf(doc, rows, previous, model.plain),
        ...pacesOf(doc, rows, previous, model.plain),
      },
    [doc, rows, previous, model.plain],
  )
  const moved = (list, kind) =>
    list.map((s) => {
      const pace = kind === "slower" || kind === "faster"
      const show = pace ? words.hours : words.num
      const gap = s.now - s.before
      return {
        key: `${s.pick.kind}${s.pick.id}`,
        pick: s.pick,
        name: words.nameOf(doc, s.pick),
        under: words.underOf(doc, s.pick),
        sub: `${t(`tibotReport.dim.${s.pick.kind}`)} · ${show(s.before)} → ${show(s.now)}`,
        value: pace
          ? t("tibotReport.times", {
              n: words.ratio(kind === "slower" ? s.now / s.before : s.before / s.now),
            })
          : `${gap > 0 ? "+" : "−"}${words.num(Math.abs(gap))}`,
        tone: kind === "slower" || kind === "up" ? "watch" : "good",
      }
    })
  // İkisi de boşsa iki boş kart çizilmez.
  const paced = signals && signals.slower.length + signals.faster.length > 0
  const versus = <VersusBar period={period} comparison={comparison} range={range} />
  const good = figures.filter((f) => f.tone === "good").length
  const bad = figures.filter((f) => f.tone === "watch").length
  const card = (kind) => (
    <Card title={t(`tibotReport.${kind}.title`)} tip={t(`tibotReport.${kind}.tip`)}>
      <SignalList items={moved(signals[kind], kind)} />
    </Card>
  )
  return (
    <Section
      title={t("tibotReport.compare.title")}
      note={
        comparison
          ? t("tibotReport.compare.note", {
              g: words.num(good),
              b: words.num(bad),
              s: words.num(figures.length - good - bad),
            })
          : t("tibotReport.noCompare")
      }
      value={(bad || good) / figures.length}
      tone={bad ? "watch" : "good"}
      text={comparison ? `${words.num(bad || good)}/${words.num(figures.length)}` : "—"}
    >
      {!comparison && versus}
      {comparison && (
        <div className="trp-stage trp-golden" data-flip="">
          <div className="trp-versus">
            {versus}
            <p>
              <span className="trp-hero-period">{words.periodName(doc.base, period)}</span>
              <b className="trp-hero-number">{words.num(stat.count)}</b>
            </p>
            <p data-before="">
              <span className="trp-hero-period">
                {words.periodName(
                  doc.base,
                  periodOfDays(doc.base, doc.today, comparison.from, comparison.to),
                )}
              </span>
              <b className="trp-hero-number">{words.num(before.count)}</b>
              <Delta now={stat.count} before={before.count} />
            </p>
          </div>
          <RaceChart key={`${range.from}${comparison.from}`} model={model} />
        </div>
      )}
      <div className="trp-golden">
        <Card title={t("tibotReport.weeks.title")} tip={t("tibotReport.weeks.tip")}>
          <WeekBars
            weeks={weeks}
            onPick={(from) =>
              onPeriod(periodOfDays(doc.base, doc.today, Math.max(0, from), from + 6))
            }
          />
        </Card>
        <Card title={t("tibotReport.figures.title")}>
          <ul className="trp-rows trp-measures">
            {figures.map((f) => (
              <li key={f.key}>
                <button
                  type="button"
                  className="trp-row w-full"
                  onClick={() => open({ kind: "metric", id: f.key })}
                >
                  <span className="trp-row-main trp-row-name">
                    {t(`tibotReport.metric.${f.key}`)}
                  </span>
                  <span className="trp-progress-numbers" data-tone={f.tone}>
                    {f.before != null && (
                      <>
                        <span>{words.metric(f.key, f.before)}</span>
                        <span aria-hidden="true">→</span>
                      </>
                    )}
                    <b>{words.metric(f.key, f.now)}</b>
                    {f.tone !== "calm" && (
                      <span className="sr-only">{t(`tibotReport.tone.${f.tone}`)}</span>
                    )}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </Card>
      </div>
      {signals && (
        <div className="trp-pair">
          {card("up")}
          {card("down")}
          {paced && card("slower")}
          {paced && card("faster")}
        </div>
      )}
    </Section>
  )
}
