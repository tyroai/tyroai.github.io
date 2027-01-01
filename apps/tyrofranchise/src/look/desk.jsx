// İş masası parçaları: özet şeridi, adım kolonları, toplu seçim. Yenileme, hakediş ve adaylar aynı parçaları kullanır.
import { useEffect, useMemo, useState } from "react"
import { num } from "@tyro/ui"
import { Big } from "@tyro/ui/look.jsx"
import "./detail.css"
import "./desk.css"

/** Özet şeridi; `onClick` verilen kutu süzgeçtir. items: [{ id, name, v, up, note, tone, on, onClick, tip }] */
export const Strip = ({ items }) => <div className="fr-olcu fr-serit" style={{ "--n": items.length }} data-light="ozet">{items.map((k) => { const inner = <><label>{k.name}</label><Big>{k.v}</Big><p>{k.up}{k.note && <span>{k.note}</span>}</p></>; return k.onClick ? <button key={k.id} type="button" aria-pressed={!!k.on} data-t={k.tone} data-tip={k.tip} onClick={k.onClick}>{inner}</button> : <div key={k.id} data-t={k.tone} data-tip={k.tip}>{inner}</div> })}</div>

/**
 * Kolonlar: çok kayıtta da açılır; her kolon ilk `step` kartı çizer, kalanı isteyince getirir.
 * lanes: [{ id, name, note, tone, mark, items, act }] · card(x, lane) · onDrop(x, lane) · can(x, lane): bu kart buraya bırakılır mı
 */
export function Lanes({ lanes, card, id = (x) => x.id, onDrop, can = () => true, step = 14, empty = "Boş", label }) {
  const [held, setHeld] = useState(null), [over, setOver] = useState(null)
  return <div className="fr-kolonlar" role="list" aria-label={label} data-tut={held ? "" : undefined} data-light="kolonlar">{lanes.map((l) => { const ok = held && held.lane !== l.id && can(held.x, l); return (
    <section key={l.id} role="listitem" className="fr-kolon" data-al={ok || undefined} data-ust={(ok && over === l.id) || undefined} style={{ "--tone": l.tone }}
      onDragOver={ok ? (e) => { e.preventDefault(); setOver(l.id) } : undefined} onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget) && setOver(null)} onDrop={(e) => { e.preventDefault(); if (ok) onDrop(held.x, l); setHeld(null); setOver(null) }}>
      <header>{l.mark ?? <i />}<h3>{l.name}</h3><b>{num(l.items.length)}</b><small>{l.note}</small>{l.act}</header>
      <Column items={l.items} step={step} empty={empty} render={(x) => <div key={id(x)} className="fr-kart2" data-light={`kart-${id(x)}`} draggable={onDrop ? true : undefined} onDragStart={onDrop && ((e) => { e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", id(x)); setTimeout(() => setHeld({ x, lane: l.id }), 0) })} onDragEnd={() => { setHeld(null); setOver(null) }} data-tutuk={(held && id(held.x) === id(x)) || undefined}>{card(x, l)}</div>} />
    </section>) })}</div>
}
function Column({ items, step, render, empty }) {
  const [n, setN] = useState(step)
  useEffect(() => setN(step), [step])
  return <div className="fr-kolon-ic">{items.length ? items.slice(0, n).map(render) : <p className="fr-bos">{empty}</p>}{items.length > n && <button type="button" className="fr-daha" onClick={() => setN((k) => k + step * 2)}>{num(items.length - n)} kayıt daha</button>}</div>
}

/** Toplu seçim: [seçilenler, { has, flip, all, clear, state }] · rows değişince olmayanlar düşer */
export function usePicks(rows) {
  const [set, setSet] = useState(() => new Set()), live = useMemo(() => rows.filter((r) => set.has(r.id)), [rows, set])
  return [live, { has: (id) => set.has(id), flip: (id) => setSet((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n }), all: () => setSet(live.length === rows.length ? new Set() : new Set(rows.map((r) => r.id))), clear: () => setSet(new Set()), every: rows.length > 0 && live.length === rows.length, some: live.length > 0 && live.length < rows.length }]
}
export const Check = ({ on, some, onChange, label }) => <input type="checkbox" className="fr-kutucuk" checked={!!on} ref={(el) => { if (el) el.indeterminate = !!some }} onChange={onChange} onClick={(e) => e.stopPropagation()} aria-label={label} />
/** Tablonun ilk sütunu */
export const pickColumn = (picks, { can = () => true, name = (r) => r.name } = {}) => ({ key: "sec", sort: false, width: "3rem", title: <Check on={picks.every} some={picks.some} onChange={picks.all} label="Hepsini seç" />, get: () => "", render: (r) => can(r) && <Check on={picks.has(r.id)} onChange={() => picks.flip(r.id)} label={`${name(r)} seç`} /> })
/** Seçim çubuğu: kaç kayıt, ne kadar, ne yapılacak */
export const PickBar = ({ n, text, onClear, children }) => n > 0 && <div className="fr-secim" role="status"><span>{num(n)} seçili{text && <small>{text}</small>}</span>{children}<button type="button" aria-label="Seçimi bırak" onClick={onClear}>×</button></div>
/** Küçük kapatılır etiket: bağlantıyla gelen süzgeç */
export const Only = ({ children, onClear }) => <span className="fv-only">{children}<button type="button" aria-label="Kaldır" onClick={onClear}>×</button></span>
/** Kaçma olasılığı: renk ve çubuk */
export const Risk = ({ v, tip }) => <span className="fr-risk" data-t={v >= 0.4 ? "kotu" : v >= 0.2 ? "uyari" : undefined} data-tip={tip}><i><u style={{ width: `${Math.min(1, v) * 100}%` }} /></i>%{Math.round(v * 100)}</span>
