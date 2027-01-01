import { memo } from "react"
import { Delta, pct, slug } from "@tyro/ui"
import { FAMILIES, seriesOf } from "./data.js"
import { fmt, shortFamily } from "../state/format.js"
import { MiniHorizon } from "./Mini.jsx"

/**
 * Aile rafı: tek zeminde yan yana dokuz ufuk. Genişlik ailenin payı, biçim mevsimi. Dokununca ışık yalnız onda kalır.
 */
export const Families = memo(function Families({ w, unit, months, region, on, onPick, ahead, phone }) {
  const rows = w.families(unit, months, region), f = fmt(unit)
  return (
    <div className="uf-raf" role="list" aria-label="Aileler" data-light="raf">
      {FAMILIES.map((family, i) => { const r = rows[i], sel = { family, region }, lit = !on || on === family; return (
        <div key={family} role="listitem" style={{ "--w": r.share }} data-quiet={!lit || undefined}>
          <button type="button" aria-pressed={on === family} data-light={`aile-${slug(family)}`} aria-label={`${family}, ${f(r.value)}`} data-tip={`${f(r.value)} · payı ${pct(r.share)}`} onClick={() => onPick(on === family ? undefined : family)}>
            <MiniHorizon past={seriesOf(sel, unit).v} run={w.run(sel, unit)} back={phone ? 12 : 20} ahead={ahead} height={phone ? 64 : 70} dim={!lit} n={r.share > 0.1 ? 34 : 16} />
            <span>{shortFamily(family)}</span><Delta v={r.yoy} />
          </button>
        </div>) })}
    </div>
  )
})
