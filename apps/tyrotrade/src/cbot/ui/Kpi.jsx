import { Link } from "react-router-dom"
import { HugeiconsIcon } from "@hugeicons/react"
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon"
import { domainStyle } from "@/cbot/domains"
import { Delta } from "./Delta"
import { IconTile } from "./IconTile"
import { Meter } from "./Meter"
import { Spark } from "./Spark"

/**
 * KPI kartı (Ember/Orelic): üstte simge + ad, içte büyük sayı + birim, altında tik ölçer ya da çizgi,
 * en altta değişim hapı. `to` verilirse kartın tamamı bağlantıdır (HIG: yön bulma, "nereye gider").
 *
 * `meter`: 0–100 oran (ilerleme gibi). `spark`: sayı dizisi. İkisi birlikte verilirse ölçer kazanır.
 */
export function Kpi({ label, value, unit, delta, deltaDir, deltaLabel, meter, meterLabel, spark, sparkInfo, icon, domain, to }) {
  const Root = to ? Link : "div"
  return (
    <Root className="cbot-kpi" style={domain ? domainStyle(domain) : undefined} {...(to ? { to } : {})}>
      <div className="cbot-kpi-head t-callout">
        {icon ? <IconTile icon={icon} size="sm" /> : null}
        <span className="cbot-kpi-label">{label}</span>
        {to ? <HugeiconsIcon className="cbot-kpi-go" icon={ArrowRight01Icon} size={14} strokeWidth={2} /> : null}
      </div>
      <div className="cbot-kpi-body">
        <div className="cbot-kpi-value">
          <span>{value ?? "—"}</span>
          {unit ? <span className="cbot-kpi-unit">{unit}</span> : null}
        </div>
        {meter != null ? (
          <Meter value={meter} label={meterLabel ?? label} valueText={value != null ? `${value}${unit ? ` ${unit}` : ""}` : undefined} />
        ) : spark ? (
          <Spark data={spark} label={label} info={sparkInfo} />
        ) : null}
        {delta || deltaLabel ? (
          <div className="cbot-kpi-foot t-callout">
            <Delta dir={deltaDir}>{delta}</Delta>
            {deltaLabel ? <span>{deltaLabel}</span> : null}
          </div>
        ) : null}
      </div>
    </Root>
  )
}

/** KPI ızgarası: kapsayıcı genişliğine göre 1 · 2 · `cols` sütun (varsayılan 3). */
export function KpiGrid({ children, cols = 3 }) {
  return (
    <div className="cbot-kpi-grid" style={{ "--cols": cols }}>
      {children}
    </div>
  )
}
