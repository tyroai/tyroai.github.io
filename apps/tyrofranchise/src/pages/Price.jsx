// Fiyat denemesi: aylık bedeli kaydır, bir yıllık etkiyi gör, beğenirsen dene. Eğrinin tepesi cironun en yüksek olduğu fiyat.
import { useMemo, useState } from "react"
import { Button, go, money, num, Slider, toast, useSize } from "@tyro/ui"
import { act, bestPrice, packages, priceImpact, setPrice, setQuery, useSel, view } from "@/state/index.js"
import { bend, Card, More, Prod, signed, Up } from "@/look/parts.jsx"
import { Bar as Fill } from "@/look/charts.jsx"
import { Tile } from "@/look/marks.jsx"

/** Fiyatı kalıcı dener; listeye eşitse deneme kalkar */
export function tryPrice(p, price) { const to = price == null || price === p.list ? null : price; if ((to ?? p.list) === p.price) return; const x = priceImpact(p.id, to ?? p.list); toast(to == null ? `${p.name} liste fiyatına döndü` : `${p.name} ₺${num(to)}: yılda ${signed(money)(x.delta)}`, { undo: setPrice(p.id, to) }) }
export const range = (p) => [Math.round((p.list * 0.7) / 10) * 10, Math.round((p.list * 1.4) / 10) * 10]

/** Eğri: yatayda aylık fiyat, dikeyde yıllık değer */
export function Curve({ p, now, best, onPrice, fixed }) {
  const [ref, { w, h }] = useSize(), [lo, hi] = range(p), L = 66, R = 22, T = 34, B = 34
  const pts = useMemo(() => Array.from({ length: 46 }, (_, i) => { const v = lo + ((hi - lo) * i) / 45; return [v, priceImpact(p.id, v).next] }), [p, lo, hi]), a = Math.min(...pts.map((q) => q[1])), b = Math.max(...pts.map((q) => q[1])), pad = (b - a) * 0.14 || 1, X = (v) => L + ((v - lo) / (hi - lo)) * (w - L - R), Y = (v) => T + (1 - (v - a + pad) / (b - a + pad * 2)) * (h - T - B), line = pts.map(([v, r]) => [X(v), Y(r)])
  const read = (e) => { const r = ref.current.getBoundingClientRect(), v = Math.max(lo, Math.min(hi, Math.round((lo + ((e.clientX - r.left - L) / (w - L - R)) * (hi - lo)) / 10) * 10)), hit = [p.list, best.to].find((q) => Math.abs(q - v) <= (hi - lo) * 0.012); onPrice(hit ?? v) }
  const up = now.delta >= 0, flip = X(now.to) > w * 0.7
  return (
    <div ref={ref} className="fw-sut ur-egri" data-sabit={fixed || undefined} onPointerDown={fixed ? undefined : (e) => { e.currentTarget.setPointerCapture(e.pointerId); read(e) }} onPointerMove={(e) => !fixed && e.buttons && read(e)}>{w > 0 && h > 80 && <svg width={w} height={h} role="img" aria-label={`${p.name}: aylık ₺${num(now.to)}, yıllık ${money(now.next)}`}>
      {[a, (a + b) / 2, b].map((v) => <g key={v}><line x1={L} x2={w - R} y1={Y(v)} y2={Y(v)} className="fv-izgara" /><text x={L - 9} y={Y(v) + 4} textAnchor="end" className="fv-eks">{money(v)}</text></g>)}
      <path d={`${bend(line)}L${X(hi)} ${h - B}L${X(lo)} ${h - B}Z`} fill={p.tone} opacity=".08" /><path d={bend(line)} fill="none" stroke={p.tone} strokeWidth="3" strokeLinecap="round" />
      <line x1={X(p.list)} x2={X(p.list)} y1={Y(p.arr)} y2={h - B} stroke="var(--ty-ink-3)" strokeDasharray="3 4" /><circle cx={X(p.list)} cy={Y(p.arr)} r="5" fill="var(--ty-paper)" stroke="var(--ty-ink-2)" strokeWidth="2" /><text x={X(p.list)} y={h - 12} textAnchor="middle" className="fv-eks">Liste ₺{num(p.list)}</text>
      {best.delta > 0 && best.to !== p.list && <g><circle cx={X(best.to)} cy={Y(best.next)} r="5" fill="var(--ty-paper)" stroke="var(--fv-pos)" strokeWidth="2.500" /><text x={X(best.to)} y={Y(best.next) - 14} textAnchor="middle" className="fv-eks" style={{ fill: "var(--ty-good)", fontWeight: 560 }}>En iyi ₺{num(best.to)}</text></g>}
      {now.to !== p.list && <><line x1={X(now.to)} x2={X(now.to)} y1={Y(now.next)} y2={h - B} stroke={p.tone} /><circle cx={X(now.to)} cy={Y(now.next)} r="9" fill={p.tone} stroke="var(--ty-paper)" strokeWidth="3" /><text x={X(now.to) + (flip ? -16 : 16)} y={Y(now.next) + 30} textAnchor={flip ? "end" : "start"} fontSize="13" fontWeight="580" fill={up ? "var(--ty-good)" : "var(--ty-bad)"}>{signed(money)(now.delta)}</text></>}
    </svg>}</div>
  )
}
/** Fiyat kartı: eğri üstte; altında fiyat, sonucu ve denemeyi başlatan düğme yan yana */
export function PriceCard({ p, draft, onDraft }) {
  const own = view.use((v) => v.dealer) != null, price = draft ?? p.price, now = useMemo(() => priceImpact(p.id, price), [p, price]), best = useMemo(() => bestPrice(p.id), [p]), [lo, hi] = range(p), done = (v) => { onDraft(null); tryPrice(p, v) }, gain = now.next - priceImpact(p.id, p.price).next
  return (
    <Card light="fiyat-egri" name={<span className="fw-baslik"><Tile i={p.i} s={34} /><span>{p.name}<small className="ty-3 ag-alt">{p.trial ? `Denemede, liste ₺${num(p.list)}` : "Aylık fiyat, yıllık değer"}</small></span></span>} side={own ? null : <>{p.trial && <Button size="sm" onClick={() => done(null)}>Listeye dön</Button>}{best.delta > 0 && best.to !== now.to && <Button size="sm" onClick={() => onDraft(best.to)}>En iyi fiyatı göster</Button>}</>}>
      <Curve {...{ p, now, best }} fixed={own} onPrice={onDraft} />
      <div className="ur-deney">
        <div className="ur-ayar"><label>Aylık fiyat</label><strong>₺{num(now.to)}</strong>{!own && <Slider label="Aylık fiyat" min={lo} max={hi} step={10} value={now.to} mark={p.list} onChange={onDraft} format={(v) => `₺${num(v)}`} />}</div>
        <div><label>Yıllık değer</label><strong>{money(now.next)}</strong><small data-t={gain > 1 ? "+" : gain < -1 ? "-" : undefined}>{Math.abs(gain) > 1 ? signed(money)(gain) : "değişmez"}</small></div>
        <div><label>Abonelik</label><strong>{num(now.live)}</strong><small>{now.lost ? `${num(Math.abs(now.lost))} ${now.lost > 0 ? "gider" : "gelir"}` : "değişmez"}</small></div>
        {!own && <Button kind="ink" disabled={now.to === p.price} onClick={() => done(now.to)}>Bu fiyatı dene</Button>}
      </div>
    </Card>
  )
}
/** Ürünler sayfasının Fiyat görünümü */
export function PriceLab({ query }) {
  const list = useSel(packages), own = view.use((v) => v.dealer) != null, on = list.find((p) => p.id === query.sec) ?? list[0], [draft, setDraft] = useState(null), bests = useMemo(() => list.map((p) => bestPrice(p.id)), [list]), nows = list.map((p) => priceImpact(p.id, p.id === on.id && draft ? draft : p.price)), total = nows.reduce((s, x) => s + x.next, 0), base = list.reduce((s, p) => s + p.arr, 0), gain = bests.reduce((s, b) => s + b.delta, 0), tries = list.filter((p) => p.trial), top = Math.max(...nows.map((n) => n.next), 1)
  const all = () => toast("En iyi fiyatlar denendi", { undo: act("Fiyat", { price: Object.fromEntries(list.map((p, i) => [p.id, bests[i].to === p.list ? undefined : bests[i].to])) }) }), reset = () => toast("Liste fiyatlarına dönüldü", { undo: act("Fiyat", { price: Object.fromEntries(list.map((p) => [p.id, undefined])) }) })
  return (
    <div className="fw-iki" style={{ "--yan": "23rem" }}>
      <PriceCard key={on.id} p={on} draft={draft} onDraft={setDraft} />
      <Card light="fiyat-liste" name={<span className="fw-buyuk"><b>{money(total)}</b>yıllık{Math.abs(total - base) > 1 && <Up v={total / base - 1} />}</span>} side={own ? null : tries.length ? <Button size="sm" onClick={reset}>Hepsini geri al</Button> : <Button size="sm" tip={`Yılda +${money(gain)}, gidecek abonelik düşülmüş`} onClick={all}>En iyileri dene</Button>}>
        <div className="fw-govde ur-govde"><ul className="fw-sira ur-fiyatlar" style={{ "--k": "minmax(0,1fr) 4.5rem 5rem" }}>{list.map((p, i) => <li key={p.id}><button type="button" aria-pressed={on.id === p.id} onClick={() => { setDraft(null); setQuery({ sec: p.id }) }}><Prod i={p.i} s={38} sub={`${num(nows[i].live)} abonelik`} /><em>₺{num(nows[i].to)}{nows[i].to !== p.list && <small>liste ₺{num(p.list)}</small>}</em><em>{money(nows[i].next)}{Math.abs(nows[i].delta) > 1 && <small><b data-t={nows[i].delta > 0 ? "+" : "-"}>{signed(money)(nows[i].delta)}</b></small>}</em><Fill v={nows[i].next / top} tone={p.tone} /></button></li>)}</ul></div>
        <footer className="fv-foot"><span /><More onClick={() => go(`urunler/${on.id}`)}>{on.name} sayfası</More></footer>
      </Card>
    </div>
  )
}
