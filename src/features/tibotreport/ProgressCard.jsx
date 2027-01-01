import { Delta } from "./Delta"
import { crewPick } from "./lib/breakdown"
import { ERROR_KEYS } from "./lib/doc"
import { useReport } from "./ReportContext"

/** Yapılanlar işe yaradı mı: her başlıkta eski çubuk üstünde bugünkü; azalan yeşil, artan turuncu. Başlıkta genel değişim: iyileşme ona göre okunur. */
export function ProgressCard({ model }) {
  const { t, doc, words, open } = useReport()
  const items = model.progress
  const top = Math.max(...items.map((p) => Math.max(p.before, p.now)))
  return (
    <section className="trp-card" aria-labelledby="trp-progress">
      <div className="trp-card-head">
        <h3 id="trp-progress" className="trp-card-title">
          {t("tibotReport.progress.title")}
        </h3>
        <div className="trp-progress-all">
          {t("tibotReport.progress.all")}
          <Delta now={model.rows.length} before={model.previous?.length} />
        </div>
      </div>
      <ul className="trp-progress">
        {items.map((p) => {
          const tone = p.now < p.before ? "good" : p.now > p.before ? "watch" : "calm"
          return (
            <li key={p.key} data-tone={tone}>
              <button
                type="button"
                className="w-full"
                onClick={() =>
                  open(
                    p.key === "crew"
                      ? crewPick(doc, t)
                      : { kind: "error", id: ERROR_KEYS.indexOf(p.key) },
                  )
                }
              >
                <span className="trp-row-name">{t(`tibotReport.progress.${p.key}`)}</span>
                <span className="trp-progress-numbers">
                  <span>{words.num(p.before)}</span>
                  <span aria-hidden="true">→</span>
                  <b>{words.num(p.now)}</b>
                  <Delta now={p.now} before={p.before} tone={tone} />
                </span>
                <span className="trp-progress-track" aria-hidden="true">
                  <span style={{ width: `${(p.before / top) * 100}%` }} />
                  <span style={{ width: `${(p.now / top) * 100}%` }} />
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
