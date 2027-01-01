import { useMemo } from "react"
import { DataState } from "@/cbot/components/DataState"
import { ConditionCard } from "./ConditionCard"
import { ProgressCard } from "./ProgressCard"
import { StateSection } from "./StateSection"
import { conditionSeries, listSeries, pickDefault, progressSeries, reportTable } from "./cropData"
import { resolveKey, useCropSelection } from "./useCropSelection"
import { useCropData } from "./useCropData"
import { useFmt } from "./useFmt"
import "./cropProgress.css"

function Body({ data, list, product, fetchedAt }) {
  const fmt = useFmt()
  const sel = useCropSelection()
  const progress = progressSeries(list)
  const condition = conditionSeries(list)
  const stage = progress.find((s) => s.key === resolveKey(progress, sel.stage, pickDefault(progress)))
  const cond = condition.find((s) => s.key === resolveKey(condition, sel.cond, pickDefault(condition)))
  const condTable = cond ? reportTable(data, cond.key) : null
  const common = { data, product, fetchedAt, fmt }
  const statesTitle = (s) => `${fmt.series(s, true)} · ${fmt.t("cbot.cropProgress.states.title")}`
  return (
    <>
      {stage ? (
        <>
          <ProgressCard {...common} items={progress} selected={stage} onSelect={sel.setStage} />
          <StateSection
            table={reportTable(data, stage.key)}
            released={data.releasedAt}
            selected={stage}
            fmt={fmt}
            pngTitle={statesTitle(stage)}
            pngName={`cropprogress-states-${stage.key}`}
          />
        </>
      ) : null}
      {cond ? <ConditionCard {...common} items={condition} selected={cond} onSelect={sel.setCond} /> : null}
      {condTable ? (
        <StateSection
          table={condTable}
          released={data.releasedAt}
          selected={cond}
          fmt={fmt}
          pngTitle={statesTitle(cond)}
          pngName={`cropcondition-states-${cond.key}`}
        />
      ) : null}
    </>
  )
}

export function CropProgressView({ product }) {
  const { status, data, fetchedAt } = useCropData()
  const list = useMemo(() => (data ? listSeries(data, product) : []), [data, product])
  if (status !== "ready") return <DataState status={status} />
  if (!list.length) return <DataState status="ready" empty />
  return <Body key={product} data={data} list={list} product={product} fetchedAt={fetchedAt} />
}
