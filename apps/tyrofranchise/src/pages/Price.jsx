// Fiyat denemesi: aylık bedeli kaydır, bir yıllık etkiyi gör. Eğrinin tepesi cironun en yüksek olduğu fiyat.
import { useMemo, useRef, useState } from "react"
import { Button, go, money, num, signedPct, Slider, toast, useSize } from "@tyro/ui"
import { act, bestPrice, packages, priceImpact, setPrice, setQuery, useSel, view } from "@/state/index.js"
import { bend, Card, Prod, signed, Up } from "@/look/parts.jsx"
import { Tile } from "@/look/marks.jsx"

/** Fiyatı kalıcı dener; listeye eşitse deneme kalkar */
export function tryPrice(p, price) { const to = price == null || price === p.list ? null : price; if ((to ?? p.list) === p.price) return; const x = priceImpact(p.id, to ?? p.list); toast(to == null ? `${p.name} liste fiyatına döndü` : `${p.name} ₺${num(to)}: yılda ${signed(money)(x.delta)}`, { undo: setPrice(p.id, to) }) }
export const range = (p) => [Math.round((p.list * 0.7) / 10) * 10, Math.round((p.list * 1.4) / 10) * 10]

/** Eğri: yatayda aylık fiyat, dikeyde yıllık değer */
export function Curve({ p, now, best, onPrice, onCommit, fixed }) {
  const [ref, { w, h }] = useSize(), last = useRef(now.to), [lo, hi] = range(p), L = 66, R = 22, T = 34, B = 34
  const pts = useMemo(() => Array.from({ length: 46 }, (_, i) => { const v = lo + ((hi - lo) * i) / 45; return [v, priceImpact(p.id, v).next] }), [p, lo, hi]), a = Math.min(...pts.map((q) => q[1])), b = Math.max(...pts.map((q) => q[1])), pad = (b - a) * 0.14 || 1, X = (v) => L + ((v - lo) / (hi - lo)) * (w - L - R), Y = (v) => T + (1 - (v - a + pad) / (b - a + pad * 2)) * (h - T - B), line = pts.map(([v, r]) => [X(v), Y(r)])
  const read = (e) => { const r = ref.current.getBoundingClientRect(), v = Math.max(lo, Math.min(hi, Math.round((lo + ((e.clientX - r.left - L) / (w - L - R)) * (hi - lo)) / 10) * 10)), hit = [p.list, best.to].find((q) => Math.abs(q - v) <= (hi - lo) * 0.012); last.current = hit ?? v; onPrice(last.current) }
  const up = now.delta >= 0, flip = X(now.to) > w * 0.7
  return (
    <div ref={ref} className="fr-sut ur-egri" data-sabit={fixed || undefined} onPointerDown={fixed ? undefined : (e) => { e.currentTarget.setPointerCapture(e.pointerId); read(e) }} onPointerMove={(e) => !fixed && e.buttons && read(e)} onPointerUp={() => !fixed && onCommit(last.current)}>{w > 0 && h > 80 && <svg width={w} height={h} role="img" aria-label={`${p.name}: aylık ₺${num(now.to)}, yıllık ${money(now.next)}`}>
      {[a, (a + b) / 2, b].map((v) => <g key={v}><line x1={L} x2={w - R} y1={Y(v)} y2={Y(v)} className="fv-izgara" /><text x={L - 9} y={Y(v) + 4} textAnchor="end" className="fv-eks">{money(v)}</text></g>)}
      <path d={`${bend(line)}L${X(hi)} ${h - B}L${X(lo)} ${h - B}Z`} fill={p.tone} opacity=".08" /><path d={bend(line)} fill="none" stroke={p.tone} strokeWidth="3" strokeLinecap="round" />
      <line x1={X(p.list)} x2={X(p.list)} y1={Y(p.arr)} y2={h - B} stroke="var(--ty-ink-3)" strokeDasharray="3 4" /><circle cx={X(p.list)} cy={Y(p.arr)} r="5" fill="var(--ty-paper)" stroke="var(--ty-ink-2)" strokeWidth="2" /><text x={X(p.list)} y={h - 12} textAnchor="middle" className="fv-eks">Liste ₺{num(p.list)}</text>
      {best.delta > 0 && best.to !== p.list && <g><circle cx={X(best.to)} cy={Y(best.next)} r="5" fill="var(--ty-paper)" stroke="var(--fv-pos)" strokeWidth="2.500" /><text x={X(best.to)} y={Y(best.next) - 14} textAnchor="middle" className="fv-eks" style={{ fill: "var(--ty-good)", fontWeight: 560 }}>En iyi ₺{num(best.to)}</text></g>}
      {now.to !== p.list && <><line x1={X(now.to)} x2={X(now.to)} y1={Y(now.next)} y2={h - B} stroke={p.tone} /><circle cx={X(now.to)} cy={Y(now.next)} r="9" fill={p.tone} stroke="var(--ty-paper)" strokeWidth="3" /><text x={X(now.to) + (flip ? -16 : 16)} y={Y(now.next) + 30} textAnchor={flip ? "end" : "start"} fontSize="13" fontWeight="580" fill={up ? "var(--ty-good)" : "var(--ty-bad)"}>{signed(money)(now.delta)}</text></>}
    </svg>}</div>
  )
}
/** Fiyatı deneyen iki parça: seçili ürünün eğrisi ve ayarı */
export function PriceCard({ p, draft, onDraft }) {
  const own = view.use((v) => v.dealer) != null, price = draft ?? p.price, now = useMemo(() => priceImpact(p.id, price), [p, price]), best = useMemo(() => bestPrice(p.id), [p]), [lo, hi] = range(p), done = (v) => { onDraft(null); tryPrice(p, v) }
  return (
    <Card light="fiyat-egri" name={<span className="fr-baslik"><Tile i={p.i} s={34} /><span>{p.name}<small className="ty-3 ag-alt">Aylık ₺{num(now.to)}{now.to !== p.list ? `, liste ₺${num(p.list)}` : ""}</small></span></span>} side={own ? null : <>{p.trial && <Button size="sm" onClick={() => done(null)}>Listeye dön</Button>}{best.delta > 0 && best.to !== p.price && <Button size="sm" kind="ink" onClick={() => done(best.to)}>₺{num(best.to)} dene</Button>}</>}>
      <div className="ur-etki"><div><label>Yıllık değer</label><strong>{money(now.next)}</strong><Up v={now.next / now.arr - 1} /></div><div><label>Fiyat farkı</label><strong>{signedPct(now.change, 0)}</strong></div><div><label>Abonelik</label><strong>{num(now.live)}</strong><span className="ty-3 ty-s">{now.lost ? `${num(Math.abs(now.lost))} ${now.lost > 0 ? "gider" : "gelir"}` : "değişmez"}</span></div></div>
      <Curve {...{ p, now, best }} fixed={own} onPrice={onDraft} onCommit={done} />
      {!own && <div className="ur-ayar"><span>₺{num(lo)}</span><Slider label="Aylık fiyat" min={lo} max={hi} step={10} value={now.to} mark={p.list} onChange={onDraft} onCommit={done} format={(v) => `₺${num(v)}`} /><span>₺{num(hi)}</span></div>}
    </Card>
  )
}
/** Ürünler sayfasının Fiyat görünümü */
export function PriceLab({ query }) {
  const list = useSel(packages), own = view.use((v) => v.dealer) != null, on = list.find((p) => p.id === query.sec) ?? list[0], [draft, setDraft] = useState(null), bests = useMemo(() => list.map((p) => bestPrice(p.id)), [list]), nows = list.map((p) => priceImpact(p.id, p.id === on.id && draft ? draft : p.price)), total = nows.reduce((s, x) => s + x.next, 0), base = list.reduce((s, p) => s + p.arr, 0), gain = bests.reduce((s, b) => s + b.delta, 0), tries = list.filter((p) => p.trial), top = Math.max(...nows.map((n) => n.next), 1)
  const all = () => toast("En iyi fiyatlar denendi", { undo: act("Fiyat", { price: Object.fromEntries(list.map((p, i) => [p.id, bests[i].to === p.list ? undefined : bests[i].to])) }) }), reset = () => toast("Liste fiyatlarına dönüldü", { undo: act("Fiyat", { price: Object.fromEntries(list.map((p) => [p.id, undefined])) }) })
  return (
    <div className="fr-iki" style={{ "--yan": "25rem" }}>
      <PriceCard key={on.id} p={on} draft={draft} onDraft={setDraft} />
      <Card name={<span className="fr-buyuk"><b>{money(total)}</b>yıllık değer{Math.abs(total - base) > 1 && <Up v={total / base - 1} />}</span>} side={own ? null : tries.length ? <Button size="sm" onClick={reset}>Hepsini geri al</Button> : <Button size="sm" kind="ink" tip={`Yılda +${money(gain)}, kaybedilecek abonelik düşülmüş`} onClick={all}>En iyi fiyatları dene</Button>}>
        <div className="fr-govde"><ul className="fr-sira ur-fiyatlar" style={{ "--k": "minmax(0,1fr) 5rem 5.5rem" }}>{list.map((p, i) => <li key={p.id}><button type="button" aria-pressed={on.id === p.id} onClick={() => { setDraft(null); setQuery({ sec: p.id }) }}><Prod i={p.i} s={34} sub={`${num(nows[i].live)} abonelik`} /><em>₺{num(nows[i].to)}<small>{nows[i].to !== p.list ? `liste ₺${num(p.list)}` : "liste"}</small></em><em>{money(nows[i].next)}<small>{Math.abs(nows[i].delta) > 1 ? <b data-t={nows[i].delta > 0 ? "+" : "-"}>{signed(money)(nows[i].delta)}</b> : "değişmedi"}</small></em><i className="ur-pay" style={{ width: `${(nows[i].next / top) * 100}%`, background: p.tone }} /></button></li>)}</ul></div>
        <footer className="fv-foot"><span>Fiyat değişince gidecek abonelik hesaba katılır</span><button type="button" className="fv-more" onClick={() => go(`urunler/${on.id}`)}>{on.name} sayfası</button></footer>
      </Card>
    </div>
  )
}
