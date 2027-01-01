import { HugeiconsIcon } from "@hugeicons/react"
import { Delta } from "../Delta"
import { FIGURE_ICONS, STEP_ICONS, TOPIC_ICONS } from "../look"
import { PickName } from "../PickName"
import { useReport } from "../ReportContext"
import { flowByMonth } from "../lib/flow"
import { linesOf } from "../lib/advice"
import { monthDate, monthOf } from "../lib/period"
import { useAdviceText } from "../useAdviceText"

// Slaytın ve tek sayfanın ortak görselleri. Ölçüleri `em`: kap ne kadarsa o kadar büyürler
// (perde, küçük önizleme, kâğıt). Basılmazlar.
const step = (i) => ({ "--i": i })

function Month({ m }) {
  const { doc, words } = useReport()
  const date = monthDate(doc.base, m)
  return (
    <span className="trs-month">
      {words.monthName(doc.base, m)}
      {(m === 0 || date.getUTCMonth() === 0) && <i>{words.year(date)}</i>}
    </span>
  )
}

/** Ay ay adet: seçili dönem renkli ve sayısıyla, gerisi sakin. */
export function Bars({ values, months }) {
  const { words } = useReport()
  const top = Math.max(...values, 1)
  return (
    <div className="trs-bars">
      {values.map((v, m) => {
        const on = m >= months.from && m <= months.to
        return (
          <div key={m} data-on={on || undefined} style={step(m)}>
            <span className="trs-bar-track">
              <span className="trs-grow" style={{ height: `${(v / top) * 100}%` }}>
                {on && !months.part && <b>{words.num(v)}</b>}
              </span>
            </span>
            <Month m={m} />
          </div>
        )
      })}
    </div>
  )
}

/** Çoktan aza: ad, çubuk, adet, değişim. */
export function Ranks({ kind, items, limit }) {
  const { words } = useReport()
  const top = Math.max(...items.map((r) => r.count), 1)
  return (
    <ul className="trs-ranks">
      {items.slice(0, limit).map((r, i) => (
        <li key={r.id} data-topic={kind === "topic" ? r.id : undefined} style={step(i)}>
          {kind === "topic" && (
            <span className="trs-icon">
              <HugeiconsIcon icon={TOPIC_ICONS[r.id]} strokeWidth={1.8} aria-hidden="true" />
            </span>
          )}
          <span className="trs-rank-name">
            <PickName pick={{ kind, id: r.id }} />
          </span>
          <span className="trs-track">
            <span className="trs-slide-in" style={{ width: `${(r.count / top) * 100}%` }} />
          </span>
          <b>{words.num(r.count)}</b>
          <Delta now={r.count} before={r.before} />
        </li>
      ))}
    </ul>
  )
}

export function FigureGrid({ figures }) {
  const { t, words } = useReport()
  return (
    <ul className="trs-figures">
      {figures.map((f, i) => (
        <li key={f.key} data-tone={f.tone} style={step(i)}>
          <span className="trs-icon">
            <HugeiconsIcon icon={FIGURE_ICONS[f.key]} strokeWidth={1.8} aria-hidden="true" />
          </span>
          <b>{words.metric(f.key, f.now)}</b>
          <span>{t(`tibotReport.metric.${f.key}`)}</span>
          {f.before != null && (
            <small>{t("tibotReport.was", { v: words.metric(f.key, f.before) })}</small>
          )}
        </li>
      ))}
    </ul>
  )
}

/** Aylık fark: yukarı birikti, aşağı eridi. */
export function FlowBars({ rows }) {
  const { doc, words } = useReport()
  const nets = flowByMonth(doc, rows).map((m) => m.in - m.out)
  const up = Math.max(...nets, 0)
  const full = up + Math.max(...nets.map((n) => -n), 0) || 1
  return (
    <div className="trs-flow" style={{ "--trs-zero": `${(up / full) * 100}%` }}>
      {nets.map((n, m) => (
        <div key={m} data-net={n > 0 ? "up" : n < 0 ? "down" : undefined} style={step(m)}>
          <span className="trs-net">
            <i className="trs-grow" style={{ height: `${(Math.abs(n) / full) * 100}%` }} />
            <b>{n > 0 ? `+${words.num(n)}` : n < 0 ? `−${words.num(-n)}` : "0"}</b>
          </span>
          <Month m={m} />
        </div>
      ))}
    </div>
  )
}

const AGES = ["week", "month", "old"]
/** Bekleyenin yaşı tek çubukta. */
export function Ages({ backlog }) {
  const { t, words } = useReport()
  return (
    <div className="trs-ages">
      <div aria-hidden="true">
        {AGES.map(
          (k, i) =>
            backlog.ages[i] > 0 && (
              <span key={k} data-age={k} style={{ flexGrow: backlog.ages[i] }} />
            ),
        )}
      </div>
      <p>
        {AGES.map((k, i) => (
          <span key={k} data-age={k}>
            {t(`tibotReport.age.${k}`)} <b>{words.num(backlog.ages[i])}</b>
          </span>
        ))}
      </p>
    </div>
  )
}

/** Bekleyen işin sahibi ekipler: toplam ve eskisi. */
export function WaitingTeams({ backlog, limit }) {
  const { t, words } = useReport()
  const teams = [...backlog.teams].sort((a, b) => b.open - a.open)
  const top = Math.max(...teams.map((r) => r.open), 1)
  return (
    <ul className="trs-ranks" data-old="">
      {teams.slice(0, limit).map((r, i) => (
        <li key={r.id} style={step(i)}>
          <span className="trs-rank-name">
            <PickName pick={{ kind: "team", id: r.id }} />
          </span>
          <span className="trs-track">
            <span className="trs-slide-in" style={{ width: `${(r.old / top) * 100}%` }} />
            <span style={{ width: `${((r.open - r.old) / top) * 100}%` }} />
          </span>
          <b>{words.num(r.open)}</b>
          <small>{r.old > 0 && t("tibotReport.backlog.old", { n: words.num(r.old) })}</small>
        </li>
      ))}
    </ul>
  )
}

/** Takip edilen başlıklar: önce ve şimdi. */
export function Progress({ items }) {
  const { t, words } = useReport()
  const top = Math.max(...items.map((p) => Math.max(p.before, p.now)), 1)
  return (
    <ul className="trs-progress">
      {items.map((p, i) => {
        const tone = p.now < p.before ? "good" : p.now > p.before ? "watch" : "calm"
        return (
          <li key={p.key} data-tone={tone} style={step(i)}>
            <span className="trs-rank-name">{t(`tibotReport.progress.${p.key}`)}</span>
            <span className="trs-pair">
              <span className="trs-slide-in" style={{ width: `${(p.before / top) * 100}%` }} />
              <span className="trs-slide-in" style={{ width: `${(p.now / top) * 100}%` }} />
            </span>
            <span className="trs-move">
              {words.num(p.before)} → <b>{words.num(p.now)}</b>
            </span>
            <Delta now={p.now} before={p.before} tone={tone} />
          </li>
        )
      })}
    </ul>
  )
}

/** Adımlar: tür, ne, etkisi; `full` ise ilk yapılacak da (gerisi Kök Neden'de). */
export function Steps({ advice, full }) {
  const { t, words } = useReport()
  const { facts, titleOf, kindOf } = useAdviceText()
  return (
    <ol className="trs-steps" data-full={full || undefined}>
      {advice.map((a, i) => (
        <li key={a.key} style={step(i)}>
          <span className="trs-icon">
            <HugeiconsIcon icon={STEP_ICONS[a.key]} strokeWidth={1.8} aria-hidden="true" />
          </span>
          <small>{kindOf(a)}</small>
          <strong>{titleOf(a)}</strong>
          {full && <p>{t(`tibotReport.advice.${a.key}.${linesOf(a).act[0]}`, facts(a))}</p>}
          <b>{t("tibotReport.perMonth", { n: words.num(a.perMonth) })}</b>
        </li>
      ))}
    </ol>
  )
}

/** Kapağın resmi verinin kendisi: her ay bir sütun, içindeki renkler o ayın konuları. */
export function Skyline({ rows }) {
  const { doc } = useReport()
  const months = flowByMonth(doc, rows).map((m) => m.in)
  const parts = months.map(() => new Map())
  for (const i of rows) {
    const part = parts[monthOf(doc.base, doc.cols.day[i])]
    const topic = doc.cols.topic[i]
    part.set(topic, (part.get(topic) ?? 0) + 1)
  }
  const top = Math.max(...months, 1)
  return (
    <div className="trs-sky" aria-hidden="true">
      {parts.map((p, m) => (
        <div
          key={m}
          className="trs-grow"
          style={{ ...step(m), height: `${(months[m] / top) * 100}%` }}
        >
          {[...p]
            .sort((a, b) => a[0] - b[0])
            .map(([topic, n]) => (
              <span key={topic} data-topic={topic} style={{ flexGrow: n }} />
            ))}
        </div>
      ))}
    </div>
  )
}
