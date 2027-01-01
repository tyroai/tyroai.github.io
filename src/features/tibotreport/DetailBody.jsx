import { useMemo } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon"
import { ActionButton } from "@/components/common/ActionButton"
import { Delta } from "./Delta"
import { MonthBars } from "./MonthBars"
import { PickName } from "./PickName"
import { RankRows } from "./RankCard"
import { RequestList } from "./RequestList"
import { useReport } from "./ReportContext"
import { StatList } from "./StatList"
import { activeCount, isPerson, rowsOf } from "./lib/filters"
import { flowByMonth } from "./lib/flow"
import { isWaiting, whereOf } from "./lib/insights"
import { monthOf, monthStart, periodOfDays } from "./lib/period"
import { monthly, rank, rankBy, statOf } from "./lib/stats"

const SIDES = {
  topic: ["dept", "service", "form", "person"],
  dept: ["topic", "form", "person"],
  form: ["dept", "topic", "person"],
  team: ["topic", "agent", "form"],
  service: ["dept", "form", "team"],
  country: ["dept", "topic"],
  company: ["dept", "topic", "person"],
  person: ["topic", "form"],
  agent: ["topic", "dept"],
  error: ["dept", "form", "person"],
  set: ["dept", "topic", "team", "form"],
  metric: ["dept", "topic", "team"],
}
const FACTS = ["speed", "slow", "handed", "repeat"]
const FEW = 4
/** Ölçünün arkasındaki talepler: "3 günü aşan"ın ekibine basınca o ekibin 3 günü aşanları açılır. */
const BEHIND = {
  slow: { mark: "slow" },
  handed: { mark: "handed" },
  reopened: { mark: "reopened" },
  backlog: { status: "open" },
}

/** Basılan sayının talepleri, önceki dönemdeki karşılığı ve bütün aylar. */
function useBehind(pick, model, filters) {
  const { doc } = useReport()
  return useMemo(() => {
    const all = rowsOf(doc, null, filters, whereOf(pick))
    const days = pick.by === "done" ? doc.cols.done : doc.cols.day
    const within = (r) => all.filter((i) => days[i] >= r.from && days[i] <= r.to)
    const waiting = isWaiting(pick)
    const range = pick.range ?? model.range
    return {
      all,
      waiting,
      range,
      rows: waiting ? all : within(range),
      previous: waiting || pick.range || !model.comparison ? null : within(model.comparison),
    }
  }, [doc, pick, model, filters])
}

/** Ayrıntının kapsamı: hangi dönem, neye göre ve üst üste binen koşullar (basınca kalkar). */
function Scope({ pick, behind, model, filters }) {
  const { t, doc, words, swap } = useReport()
  const { base, today } = doc
  const span = (r) => words.periodName(base, periodOfDays(base, today, r.from, r.to))
  const drop = (key) => {
    const where = { ...pick.where }
    delete where[key]
    swap({ ...pick, where })
  }
  const active = activeCount(filters)
  const applied = active > 0 && t("tibotReport.filter.applied", { n: words.num(active) })
  const keys = pick.kind === "set" ? [] : Object.keys(pick.where ?? {})
  return (
    <>
      <p className="trp-detail-note">
        {[
          behind.waiting ? t("tibotReport.now") : span(behind.range),
          pick.by && pick.kind !== "set" && t("tibotReport.flow.out"),
          behind.previous &&
            t(`tibotReport.versus.${model.comparison.kind}`, { p: span(model.comparison) }),
          applied,
        ]
          .filter(Boolean)
          .join(" · ")}
      </p>
      {keys.length > 0 && (
        <div className="trp-chips">
          {keys.map((key) => {
            const [what, value] = words.conditionOf(doc, key, pick.where)
            return (
              <button key={key} type="button" className="trp-chip" onClick={() => drop(key)}>
                <span className="sr-only">{t("tibotReport.filter.remove")} </span>
                <span>{what}</span>
                <b data-private={isPerson(key) ? "" : undefined}>{value}</b>
                <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2.2} aria-hidden="true" />
              </button>
            )
          })}
        </div>
      )}
    </>
  )
}

/** Yükün geldiği yerler. Basılan satır koşulları taşır: içinde açılan, yazan sayının kendisidir. */
function Sides({ pick, behind, model }) {
  const { t, doc } = useReport()
  const { rows, previous } = behind
  const where = whereOf(pick)
  const skip = {
    dept: model.hiddenDept,
    form: (id) => id === 0,
    ...Object.fromEntries(
      ["person", "agent", "service", "team", "company"].map((k) => [k, (id) => !doc.names[k][id]]),
    ),
  }
  return SIDES[pick.kind]
    .filter((kind) => where[kind] == null || Array.isArray(where[kind]))
    .map((kind) => {
      const items = rank(doc, rows, previous, kind, skip[kind])
      if (!items.length) return null
      return (
        <section key={kind}>
          <h3 className="trp-card-title">{t(`tibotReport.by.${kind}`)}</h3>
          <RankRows
            kind={kind}
            items={items}
            limit={FEW}
            where={where}
            range={pick.range}
            by={pick.by}
          />
        </section>
      )
    })
}

/** Bir kalem ya da küme: adet, seyir, dört ölçü, yükün geldiği yerler ve taleplerin kendisi. */
function EntityDetail({ pick, model, filters }) {
  const { t, doc, words, open, narrow } = useReport()
  const behind = useBehind(pick, model, filters)
  const { all, rows, previous, waiting, range } = behind
  const stat = statOf(doc, rows)
  const { base, today } = doc
  const months = waiting
    ? { from: 0, to: monthOf(base, today) }
    : {
        from: monthOf(base, range.from),
        to: monthOf(base, range.to),
        part: pick.range ? false : model.months.part,
      }
  // Açık işte süre ölçüleri yok: henüz kapanmadı.
  const facts = waiting ? ["old", "handed", "repeat"] : FACTS
  const value = {
    old: rowsOf(doc, null, filters, { ...whereOf(pick), mark: "old" }).length / (rows.length || 1),
    speed: stat.hours,
    slow: stat.slow,
    handed: stat.handed,
    repeat: stat.repeat,
  }
  return (
    <>
      <Scope pick={pick} behind={behind} model={model} filters={filters} />
      <p className="trp-detail-lead">
        <span className="trp-big">{words.num(rows.length)}</span>
        <span className="trp-detail-unit">{t("tibotReport.requests")}</span>
        <Delta now={rows.length} before={previous?.length} />
        {/* Raporun dönemi açılışa bakar: kapanana göre filtre kurulamaz. */}
        {!pick.by && (
          <ActionButton tone="soft" size="inline" onClick={() => narrow(pick)}>
            {t("tibotReport.only")}
          </ActionButton>
        )}
      </p>
      {waiting && <h3 className="trp-card-title">{t("tibotReport.opened")}</h3>}
      <MonthBars
        values={pick.by ? flowByMonth(doc, all).map((m) => m.out) : monthly(doc, all, "demand")}
        months={months}
        label={(v) => words.num(v ?? 0)}
        title={t("tibotReport.byMonth")}
        onPick={
          waiting
            ? undefined
            : (m) =>
                open({
                  ...pick,
                  range: {
                    from: monthStart(base, m),
                    to: Math.min(today, monthStart(base, m + 1) - 1),
                  },
                })
        }
      />
      <dl className="trp-facts" data-count={facts.length}>
        {facts.map((k) => (
          <div key={k}>
            <dt>{t(k === "old" ? "tibotReport.age.old" : `tibotReport.metric.${k}`)}</dt>
            <dd>
              {k === "speed" ? words.hours(value[k]) : value[k] == null ? "—" : words.pct(value[k])}
            </dd>
          </div>
        ))}
      </dl>
      <Sides pick={pick} behind={behind} model={model} />
      <RequestList rows={rows} start={waiting ? "long" : "new"} />
    </>
  )
}

/** Bir ölçü: seyri, ne demek olduğu, en kötüden iyiye ekiplerle konular ve arkasındaki talepler. */
function MetricDetail({ pick, model, filters }) {
  const { t, doc, words, open } = useReport()
  const metric = pick.id
  const where = BEHIND[metric]
  const behind = useBehind({ ...pick, where }, model, filters)
  const show = (v) => words.metric(metric, v)
  const votes = metric === "happy" ? statOf(doc, model.rows).votes : null
  const lists = useMemo(() => {
    if (metric === "demand") return null
    if (metric === "backlog")
      return {
        team: model.backlog.teams
          .map((r) => ({ id: r.id, value: r.open }))
          .sort((a, b) => b.value - a.value),
      }
    return {
      team: rankBy(doc, model.rows, "team", metric),
      topic: rankBy(doc, model.rows, "topic", metric),
    }
  }, [doc, metric, model])
  return (
    <>
      <Scope pick={pick} behind={behind} model={model} filters={filters} />
      <p className="trp-detail-note">{t(`tibotReport.metric.${metric}.what`)}</p>
      {votes && (
        <dl className="trp-facts">
          {Object.entries(votes).map(([k, n]) => (
            <div key={k}>
              <dt>{t(`tibotReport.votes.${k}`)}</dt>
              <dd>{words.num(n)}</dd>
            </div>
          ))}
        </dl>
      )}
      <MonthBars
        values={monthly(doc, model.all, metric)}
        months={model.months}
        label={show}
        title={t("tibotReport.byMonth")}
      />
      {lists ? (
        Object.entries(lists).map(([kind, items]) => (
          <section key={kind}>
            <h3 className="trp-card-title">{t(`tibotReport.by.${kind}`)}</h3>
            <ul className="trp-rows">
              {items.slice(0, 6).map((r) => (
                <li key={r.id}>
                  <button
                    type="button"
                    className="trp-row w-full"
                    onClick={() => open({ kind, id: r.id, where })}
                  >
                    <span className="trp-row-main">
                      <PickName pick={{ kind, id: r.id }} />
                    </span>
                    <span className="trp-row-count">{show(r.value)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))
      ) : (
        <Sides pick={pick} behind={behind} model={model} />
      )}
      {(where || metric === "demand") && (
        <RequestList rows={behind.rows} start={metric === "demand" ? "new" : "long"} />
      )}
    </>
  )
}

export function DetailBody({ pick, model, filters }) {
  const Body =
    pick.kind === "metric" ? MetricDetail : pick.kind === "list" ? StatList : EntityDetail
  return (
    <div className="trp-detail">
      <Body key={`${pick.kind}${pick.id}`} pick={pick} model={model} filters={filters} />
    </div>
  )
}
