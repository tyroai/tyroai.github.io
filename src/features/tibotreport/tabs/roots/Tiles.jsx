import { crewPick, trendTone } from "../../lib/breakdown"
import { ERROR_KEYS } from "../../lib/doc"
import { Delta } from "../../Delta"
import { useReport } from "../../ReportContext"

/** Takip edilen başlık: ne sayıldığı, dönemdeki adedi, öncekine göre değişimi ve ay ay seyri. */
function TrendTile({ name, what, item, months, onClick }) {
  const { t, words } = useReport()
  const top = Math.max(...item.months, 1)
  const tone = trendTone(item)
  return (
    <button type="button" className="trp-card trp-trend" onClick={onClick}>
      <span className="trp-card-title">{name}</span>
      <span className="trp-row-sub">{what}</span>
      <span className="trp-trend-now">
        <b className="trp-big">{words.num(item.count)}</b>
        <Delta now={item.count} before={item.before} tone={tone} />
        {item.before != null && (
          <span className="trp-row-sub">{t("tibotReport.was", { v: words.num(item.before) })}</span>
        )}
      </span>
      <span className="trp-spark" data-tone={tone} aria-hidden="true">
        {item.months.map((n, m) => (
          <span
            key={m}
            data-on={(m >= months.from && m <= months.to) || undefined}
            style={{ height: `${(n / top) * 100}%` }}
          />
        ))}
      </span>
    </button>
  )
}

export function TrendTiles({ crew, errors, months }) {
  const { t, doc, words, open } = useReport()
  return (
    <div className="trp-thirds">
      {crew && (
        <TrendTile
          name={t("tibotReport.progress.crew")}
          what={t("tibotReport.progress.crew.what")}
          item={crew}
          months={months}
          onClick={() => open(crewPick(doc, t))}
        />
      )}
      {errors.map((e) => (
        <TrendTile
          key={e.id}
          name={words.nameOf(doc, { kind: "error", id: e.id })}
          what={t(`tibotReport.progress.${ERROR_KEYS[e.id]}.what`)}
          item={e}
          months={months}
          onClick={() => open({ kind: "error", id: e.id })}
        />
      ))}
    </div>
  )
}

/** Ani artış: bu hafta kaç geldi, genelde kaç gelirdi. */
export function SpikeTiles({ spikes }) {
  const { t, doc, words, open } = useReport()
  if (!spikes.length) return <p className="trp-card trp-none">{t("tibotReport.signal.none")}</p>
  return (
    <div className="trp-thirds">
      {spikes.map(({ pick, now, before }) => (
        <button
          key={`${pick.kind}${pick.id}`}
          type="button"
          className="trp-card trp-trend"
          onClick={() => open(pick)}
        >
          <span className="trp-row-sub">
            {[t(`tibotReport.dim.${pick.kind}`), words.underOf(doc, pick)]
              .filter(Boolean)
              .join(" · ")}
          </span>
          <span className="trp-card-title">{words.nameOf(doc, pick)}</span>
          <span className="trp-trend-now">
            <b className="trp-big">{words.num(now)}</b>
            {before > 0 && (
              <span className="trp-delta" data-tone="watch">
                {t("tibotReport.times", { n: words.ratio(now / before) })}
              </span>
            )}
            <span className="trp-row-sub">
              {before > 0
                ? t("tibotReport.spikes.sub", { n: words.ratio(before) })
                : t("tibotReport.spikes.new")}
            </span>
          </span>
        </button>
      ))}
    </div>
  )
}
