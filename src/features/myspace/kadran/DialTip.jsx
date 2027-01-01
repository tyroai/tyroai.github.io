import { useLocale } from "@/hooks/useLocale"
import { hhmm } from "./lib/dayModel"

export function DialTip({ tip }) {
  const { t } = useLocale()
  const x = tip?.item
  const start = x ? ("start" in x ? x.start : x.at) : 0
  const end = x && "end" in x && x.end !== x.start ? x.end : null
  return (
    <div
      className="kd-tip"
      data-on={x ? "" : undefined}
      aria-hidden="true"
      style={tip ? { left: tip.left, top: tip.top } : undefined}
    >
      {x && (
        <>
          <b>{x.title}</b>
          <span className="num">
            {hhmm(start)}
            {end != null && `–${hhmm(end)}`}
            {x.meta ? ` · ${x.meta}` : ""}
          </span>
          {x.conflict && (
            <span className="kd-tip-clash">{t("kadran.tip.clash", { names: x.conflict })}</span>
          )}
        </>
      )}
    </div>
  )
}
