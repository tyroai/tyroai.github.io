import { HugeiconsIcon } from "@hugeicons/react"
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon"
import { InfoTip } from "@/components/common/InfoTip"
import { BOX_ICONS } from "./boxLook"
import { PickName } from "./PickName"
import { useReport } from "./ReportContext"
import { pickOf } from "./lib/boxes"
import { isPerson } from "./lib/filters"

const ROWS = 5

/** Sıralamanın satırları; kutuda ilk beş, tam listede hepsi aynı görünür. `ranks`: aranınca da asıl sırası. */
export function StatRows({ box, items, top, ranks }) {
  const { words, open } = useReport()
  const say = (v) =>
    box.order === "fast" ? words.hours(v) : `${box.order === "rise" ? "+" : ""}${words.num(v)}`
  return (
    <ol className="tst-rows" data-hue={box.hue} data-private={isPerson(box.kind) ? "" : undefined}>
      {items.map((r, i) => (
        <li key={r.id} data-topic={box.kind === "topic" ? r.id : undefined}>
          <button type="button" className="tst-row" onClick={() => open(pickOf(box, r.id))}>
            <span className="tst-rank">{words.num(ranks ? ranks.get(r.id) : i + 1)}</span>
            <PickName pick={{ kind: box.kind, id: r.id }} />
            <b>{say(r.value)}</b>
            <span className="tst-track" aria-hidden="true">
              <span style={{ width: `${(r.value / top) * 100}%` }} />
            </span>
          </button>
        </li>
      ))}
    </ol>
  )
}

/** Bir sıralama: başlığa (ya da boş yere) basınca tam liste, satıra basınca o talepler. */
export function StatBox({ box, data, tip }) {
  const { t, open } = useReport()
  const title = t(`tibotReport.stat.${box.key}`)
  const items = data.slice(0, ROWS)
  // Ok, başlığın son sözcüğünden kopup alt satıra tek başına düşmesin.
  const cut = title.lastIndexOf(" ") + 1
  const top = Math.max(...items.map((r) => r.value), 1e-9)
  return (
    <section className="trp-card tst-box" data-hue={box.hue} aria-label={title}>
      <div className="tst-head">
        <span className="tst-icon">
          <HugeiconsIcon icon={BOX_ICONS[box.key]} strokeWidth={1.8} aria-hidden="true" />
        </span>
        <h4>
          {items.length ? (
            <button
              type="button"
              className="tst-open"
              onClick={() => open({ kind: "list", id: box.key, label: title })}
            >
              {title.slice(0, cut)}
              <span>
                {title.slice(cut)}
                <HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={2} aria-hidden="true" />
              </span>
            </button>
          ) : (
            title
          )}
        </h4>
        {tip && <InfoTip text={tip} />}
      </div>
      {items.length ? (
        <StatRows box={box} items={items} top={top} />
      ) : (
        <p className="trp-none">{t("tibotReport.stats.none")}</p>
      )}
    </section>
  )
}
