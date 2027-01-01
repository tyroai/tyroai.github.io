// Ayrıntı sayfasının iskeleti: üstte kimlik ve işler, altında rakamlar, sekmeler. Bayi, müşteri ve ürün aynı düzeni okur.
import ArrowLeft01Icon from "@hugeicons/core-free-icons/ArrowLeft01Icon"
import { Button, useRoute } from "@tyro/ui"
import { back, setQuery } from "@/state/index.js"
import { Big } from "@tyro/ui/look.jsx"
import { Trend } from "./charts.jsx"
import "./detail.css"

/** tabs: [{ id, label, n }] · kpis: [{ name, v, up, note, data, onClick, tip }] · home: geri dönülecek liste */
export function Detail({ home, mark, name, tags, sub, acts, kpis = [], tabs, tab, children, tall, className = "" }) {
  return (
    <div className={`fv-page fr-ayrinti ${className}`} data-uzun={tall || undefined}>
      <header className="fr-kunye">
        {home && <Button kind="ghost" icon={ArrowLeft01Icon} tip="Geri" aria-label="Geri" onClick={() => back(home)} />}
        <span className="fr-kunye-im">{mark}</span>
        <div className="fr-kunye-ad"><h2>{name}</h2><p>{tags}{sub && <span>{sub}</span>}</p></div>
        <div className="fr-kunye-is">{acts}</div>
      </header>
      {kpis.length > 0 && <div className="fr-olcu" style={{ "--n": kpis.length }} data-light="olculer">{kpis.map((k) => { const inner = <><label>{k.name}</label><Big>{k.v}</Big><p>{k.up}{k.note && <span>{k.note}</span>}</p>{k.data && <Trend data={k.data} w={66} h={26} tone="var(--fv-cast)" fill />}</>; return k.onClick ? <button key={k.name} type="button" onClick={k.onClick} data-tip={k.tip}>{inner}</button> : <div key={k.name} data-tip={k.tip}>{inner}</div> })}</div>}
      {tabs && <div className="fr-sekme" role="tablist" data-light="sekmeler">{tabs.map((t) => <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => setQuery({ sekme: t.id === tabs[0].id ? null : t.id, q: null })}>{t.label}{t.n != null && <small>{t.n}</small>}</button>)}</div>}
      <div className="fr-ayrinti-ic">{children}</div>
    </div>
  )
}
/** Açık sekme: adres doğruysa o, yoksa ilki */
export const useTab = (tabs) => { const { query } = useRoute("genel"); return tabs.some((t) => t.id === query.sekme) ? query.sekme : tabs[0].id }
