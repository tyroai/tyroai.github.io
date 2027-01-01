import { useReport } from "../ReportContext"
import { headlineOf, yearFlow } from "./deck"
import { verdictOf } from "../lib/verdict"
import { Ages, Bars, FigureGrid, FlowBars, Ranks, Steps } from "./kit"
import { Scope } from "./Slide"

function Part({ title, note, children }) {
  return (
    <section>
      <h3>{title}</h3>
      {note && <p>{note}</p>}
      {children}
    </section>
  )
}

/** Toplantıya götürülecek tek sayfa (A4 dik). Kişi adı yok. */
export function Sheet({ model, scope, asOf }) {
  const { t, doc, words } = useReport()
  const { stat, before, figures, backlog, roots } = model
  const verdict = verdictOf(stat.count, before?.count ?? null, figures)
  const flow = yearFlow(doc, model)
  const grew = flow.in - flow.out
  const way = grew > 0 ? "up" : grew < 0 ? "down" : "flat"
  return (
    <article className="trs-sheet">
      <header>
        <h1>{t("tibotReport.present.cover")}</h1>
        <Scope scope={scope} />
        {verdict && <h2>{words.verdict(verdict).filter(Boolean).join(" ")}</h2>}
      </header>
      <div className="trs-golden">
        <div className="trs-lead">
          <b>{words.num(stat.count)}</b>
          <span>{t("tibotReport.requests")}</span>
        </div>
        <Bars values={model.demand} months={model.months} />
      </div>
      <FigureGrid figures={figures} />
      <div className="trs-two">
        <Part title={t("tibotReport.by.topic")}>
          <Ranks kind="topic" items={model.topics} limit={5} />
        </Part>
        <Part title={t("tibotReport.by.dept")}>
          <Ranks kind="dept" items={model.depts} limit={5} />
        </Part>
      </div>
      <div className="trs-two">
        <Part
          title={t("tibotReport.flow.title")}
          note={t(`tibotReport.flow.${way}`, {
            a: words.num(flow.in),
            b: words.num(flow.out),
            n: words.num(Math.abs(grew)),
          })}
        >
          <FlowBars rows={model.all} />
        </Part>
        <Part
          title={t("tibotReport.backlog.title")}
          note={headlineOf("waiting", { doc, model, words, t })}
        >
          <Ages backlog={backlog} />
        </Part>
      </div>
      {roots.advice.length > 0 && (
        <Part title={t("tibotReport.steps.title")}>
          <Steps advice={roots.advice} />
        </Part>
      )}
      <footer>
        <span>{t("tibotReport.asOf", { d: asOf, n: words.num(doc.cols.day.length) })}</span>
        <span>{t("tibotReport.present.approx", { p: words.pct(doc.method.accuracy / 100) })}</span>
      </footer>
    </article>
  )
}
