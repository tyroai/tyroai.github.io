import { useState } from "react"
import { SearchField } from "@/components/common/SearchField"
import { useReport } from "../ReportContext"
import { TOPIC_KEYS } from "../lib/doc"
import { activeCount, MARKS, SPEED_KEYS, STATUSES, toggle } from "../lib/filters"
import { ActiveFilters } from "./ActiveFilters"
import { FilterSearch } from "./FilterSearch"
import { PickList } from "./PickList"

const DAYS = [0, 1, 2, 3, 4, 5, 6]

function Chips({ label, items }) {
  const { words } = useReport()
  return (
    <div role="group" aria-label={label} className="trp-chips">
      {items.map((o) => (
        <button
          key={o.key}
          type="button"
          className="trp-chip"
          aria-pressed={o.picked}
          disabled={!o.count && !o.picked}
          data-topic={o.topic}
          onClick={o.onPick}
        >
          {o.topic != null && <i className="trp-dot" aria-hidden="true" />}
          {o.name}
          <span>{words.num(o.count)}</span>
        </button>
      ))}
    </div>
  )
}

/**
 * Filtrenin içi: tek arama kutusu, seçilenler, hazır seçimler; sonra soruya göre gruplar (kimden, ne
 * hakkında, BT tarafında, süre). Karşılığı kalmayan çip basılmaz.
 */
export function FilterBody({ draft, setDraft, counts, period }) {
  const { t, words } = useReport()
  const [query, setQuery] = useState("")
  const pick = (group, id) => setDraft((f) => toggle(f, group, id))
  const chip = (group, id, name, more) => ({
    key: `${group}${id}`,
    name,
    count: counts[group].get(id) ?? 0,
    picked: draft[group].includes(id),
    onPick: () => pick(group, id),
    ...more,
  })
  const list = (dim, start) => (
    <PickList
      key={dim}
      dim={dim}
      counts={counts[dim]}
      picked={draft[dim]}
      onPick={(id) => pick(dim, id)}
      start={start}
    />
  )
  return (
    <>
      <SearchField
        value={query}
        onChange={setQuery}
        placeholder={t("tibotReport.filter.find")}
        label={t("tibotReport.filter.find")}
      />
      {activeCount(draft) > 0 && (
        <section>
          <h3>{t("tibotReport.filter.picked")}</h3>
          <ActiveFilters filters={draft} onFilters={setDraft} />
        </section>
      )}
      {query.trim() ? (
        <FilterSearch query={query} counts={counts} draft={draft} onPick={pick} />
      ) : (
        <>
          <section>
            <h3>{t("tibotReport.filter.quick")}</h3>
            <Chips
              label={t("tibotReport.filter.quick")}
              items={[
                ...STATUSES.map((id) => chip("status", id, t(`tibotReport.status.${id}`))),
                ...MARKS.map((id) => chip("mark", id, t(`tibotReport.mark.${id}`))),
              ]}
            />
          </section>
          <section>
            <h3>{t("tibotReport.filter.who")}</h3>
            <div className="trp-lists">
              {list("dept", true)}
              {list("company")}
              {list("country")}
              {list("person")}
            </div>
          </section>
          <section>
            <h3>{t("tibotReport.filter.what")}</h3>
            <Chips
              label={t("tibotReport.by.topic")}
              items={TOPIC_KEYS.map((key, id) =>
                chip("topic", id, t(`tibotReport.topic.${key}`), { topic: id }),
              )}
            />
            <div className="trp-lists">
              {list("form")}
              {list("service")}
              {list("error")}
            </div>
          </section>
          <section>
            <h3>{t("tibotReport.filter.it")}</h3>
            <div className="trp-lists">
              {list("team")}
              {list("agent")}
            </div>
          </section>
          <section>
            <h3>{t("tibotReport.filter.time")}</h3>
            <Chips
              label={t("tibotReport.speed.title")}
              items={SPEED_KEYS.map((key, id) => chip("speed", id, t(`tibotReport.speed.${key}`)))}
            />
            <Chips
              label={t("tibotReport.week.title")}
              items={DAYS.map((id) => chip("weekday", id, words.weekday(id)))}
            />
          </section>
          <section>
            <h3>{t("tibotReport.scope")}</h3>
            <div className="trp-chips">
              <button
                type="button"
                className="trp-chip"
                aria-pressed={draft.it}
                onClick={() => setDraft((f) => ({ ...f, it: !f.it }))}
              >
                {t("tibotReport.scope.it")}
              </button>
            </div>
          </section>
          <p className="trp-detail-note">{t("tibotReport.filter.counts", { p: period })}</p>
        </>
      )}
    </>
  )
}
