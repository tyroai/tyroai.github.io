import { flowPick } from "./lib/flow"
import { useReport } from "./ReportContext"

const AGES = ["week", "month", "old"]
const TEAMS = 3

/** Şu an açık duran iş: sayı, yaşa göre tek çubuk; dönemde gelen ve kapanan; en çok eski işi olan ekipler. */
export function BacklogCard({ backlog, flow }) {
  const { t, doc, words, open } = useReport()
  const teams = backlog.teams.filter((r) => r.old > 0).slice(0, TEAMS)
  return (
    <section className="trp-card" aria-labelledby="trp-backlog">
      <h3 id="trp-backlog" className="trp-card-title">
        {t("tibotReport.backlog.title")}
      </h3>
      <button
        type="button"
        className="trp-backlog-top w-full"
        onClick={() => open({ kind: "metric", id: "backlog" })}
      >
        <span className="trp-big">{words.num(backlog.open)}</span>
        <span className="trp-ages" aria-hidden="true">
          {AGES.map(
            (k, i) =>
              backlog.ages[i] > 0 && (
                <span key={k} data-age={k} style={{ flexGrow: backlog.ages[i] }} />
              ),
          )}
        </span>
        <span className="trp-legend">
          {AGES.map((k, i) => (
            <span key={k} data-age={k}>
              {t(`tibotReport.age.${k}`)} <b>{words.num(backlog.ages[i])}</b>
            </span>
          ))}
        </span>
      </button>
      <div className="trp-facts">
        {["in", "out"].map((side) => (
          <button key={side} type="button" onClick={() => open(flowPick(t, side))}>
            {t(`tibotReport.flow.${side}`)}
            <b>{words.num(flow[side])}</b>
          </button>
        ))}
      </div>
      {teams.length > 0 && (
        <ul className="trp-rows">
          {teams.map((r) => (
            <li key={r.id}>
              <button
                type="button"
                className="trp-row w-full"
                onClick={() =>
                  open({ kind: "team", id: r.id, where: { status: "open", mark: "old" } })
                }
              >
                <span className="trp-row-main">
                  <span className="trp-row-name">
                    {words.nameOf(doc, { kind: "team", id: r.id })}
                  </span>
                </span>
                <span className="trp-row-count">
                  {t("tibotReport.backlog.old", { n: words.num(r.old) })}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
