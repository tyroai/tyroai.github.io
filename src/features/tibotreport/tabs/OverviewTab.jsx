import { BacklogCard } from "../BacklogCard"
import { ProgressCard } from "../ProgressCard"
import { RankCard } from "../RankCard"
import { useReport } from "../ReportContext"
import { Section } from "../Section"
import { Stage } from "../Stage"
import { StepTiles } from "../StepTiles"

/** Giriş: ne oldu · nereden geliyor · neredeyiz · ne yapmalı. Ayrıntısı öteki sekmelerde. */
export function OverviewTab({ model, filters, onPeriod }) {
  const { t } = useReport()
  const topTopics = model.topics.slice(0, 3).reduce((n, r) => n + r.count, 0)
  return (
    <>
      <Stage model={model} onMonth={(end) => onPeriod({ span: 1, end })} />
      <Section
        title={t("tibotReport.source.title")}
        note={t("tibotReport.source.note")}
        value={topTopics / model.rows.length}
      >
        <div className="trp-pair">
          <RankCard kind="topic" items={model.topics} title={t("tibotReport.by.topic")} />
          {filters.dept.length === 1 ? (
            <RankCard kind="form" items={model.forms} title={t("tibotReport.by.form")} />
          ) : (
            <RankCard kind="dept" items={model.depts} title={t("tibotReport.by.dept")} />
          )}
        </div>
      </Section>
      <Section
        title={t("tibotReport.state.title")}
        note={t("tibotReport.state.note")}
        value={model.backlog.open ? model.backlog.old / model.backlog.open : 0}
        tone="watch"
      >
        <div className="trp-pair">
          <BacklogCard backlog={model.backlog} flow={model.flow} />
          {model.progress.length > 0 && <ProgressCard model={model} />}
        </div>
      </Section>
      {model.roots.advice.length > 0 && (
        <Section
          title={t("tibotReport.steps.title")}
          note={t("tibotReport.steps.note")}
          value={model.roots.reach}
        >
          <StepTiles advice={model.roots.advice} />
        </Section>
      )}
    </>
  )
}
