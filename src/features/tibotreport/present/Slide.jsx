import { useReport } from "../ReportContext"
import { verdictOf } from "../lib/verdict"
import { headlineOf, yearFlow } from "./deck"
import {
  Ages,
  Bars,
  FigureGrid,
  FlowBars,
  Progress,
  Ranks,
  Skyline,
  Steps,
  WaitingTeams,
} from "./kit"

/** Raporun kapsamı tek satırda: dönem, neye göre, açık filtreler (kişi adı yok). */
export function Scope({ scope }) {
  return (
    <p className="trs-scope">
      {scope.map((part) => (
        <span key={part}>{part}</span>
      ))}
    </p>
  )
}

function Cover({ model, scope }) {
  const { t } = useReport()
  const [period, ...rest] = scope
  return (
    <>
      <Skyline rows={model.all} />
      <div className="trs-cover">
        <h2>{t("tibotReport.present.cover")}</h2>
        <p>{period}</p>
        <Scope scope={rest} />
      </div>
    </>
  )
}

function Glance({ model }) {
  const { t, words } = useReport()
  const { stat, before, figures } = model
  const verdict = verdictOf(stat.count, before?.count ?? null, figures)
  return (
    <div className="trs-golden">
      <div className="trs-lead">
        <b>{words.num(stat.count)}</b>
        <span>{t("tibotReport.requests")}</span>
        {verdict?.figure && <p data-tone={verdict.figure.tone}>{words.verdict(verdict)[1]}</p>}
      </div>
      <Bars values={model.demand} months={model.months} />
    </div>
  )
}

function Flowing({ model }) {
  const { t, doc, words } = useReport()
  const flow = yearFlow(doc, model)
  return (
    <>
      <dl className="trs-facts">
        {["in", "out"].map((side) => (
          <div key={side}>
            <dt>{t(`tibotReport.flow.${side}`)}</dt>
            <dd>{words.num(flow[side])}</dd>
          </div>
        ))}
      </dl>
      <FlowBars rows={model.all} />
    </>
  )
}

function Waiting({ model }) {
  return (
    <>
      <Ages backlog={model.backlog} />
      <WaitingTeams backlog={model.backlog} limit={6} />
    </>
  )
}

const BODY = {
  glance: Glance,
  figures: ({ model }) => <FigureGrid figures={model.figures} />,
  topics: ({ model }) => <Ranks kind="topic" items={model.topics} limit={6} />,
  depts: ({ model }) => <Ranks kind="dept" items={model.depts} limit={6} />,
  flow: Flowing,
  waiting: Waiting,
  progress: ({ model }) => <Progress items={model.progress} />,
  steps: ({ model }) => <Steps advice={model.roots.advice} full />,
}

/** Tek slayt: başlıkta verinin söylediği cümle, altında tek görsel, dipte kapsam ve sıra. */
export function Slide({ name, model, scope, at, of }) {
  const { t, doc, words } = useReport()
  if (name === "cover")
    return (
      <article className="trs-slide" data-slide="cover">
        <Cover model={model} scope={scope} />
      </article>
    )
  const Body = BODY[name]
  return (
    <article className="trs-slide" data-slide={name}>
      <header>
        <p>{t(`tibotReport.present.${name}`)}</p>
        <h2>{headlineOf(name, { doc, model, words, t })}</h2>
      </header>
      <div className="trs-body">
        <Body model={model} />
      </div>
      <footer>
        <Scope scope={scope} />
        <span>
          {words.num(at + 1)} / {words.num(of)}
        </span>
      </footer>
    </article>
  )
}
