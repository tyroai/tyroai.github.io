// Atamalar: kişi çizelgesi. Solda kişi, sağda haftalar; her çubuk bir iş. Sıkışanlar üstte ve açık durur.
// İş devretmenin iki yolu var, ikisi de aynı eylemi çağırır: çubuğu kişiye sürüklemek ya da çubuğa basıp kişiyi seçmek.
import { useEffect, useMemo, useRef, useState } from "react"
import { createPortal } from "react-dom"
import ArrowDown01Icon from "@hugeicons/core-free-icons/ArrowDown01Icon"
import ArrowLeft01Icon from "@hugeicons/core-free-icons/ArrowLeft01Icon"
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon"
import LayerAddIcon from "@hugeicons/core-free-icons/LayerAddIcon"
import { Button, Face, Lens, Segmented, clamp, floatApp, hideTip, num, pct, useRoute } from "@tyro/ui"
import { FULL, HOME, LAST, MEMBER, PROJECT, SKILLS, TEAM, actions, balance, closeLens, movable, openLens, openProject, setQuery, when, yarn } from "@/state/index.js"
import { Card, Key, Only, Swatch, Who, heat, squeezeOut, useFew, useWeeks, weekLabel } from "@/look/parts.jsx"
import { BalanceLens } from "./Balance.jsx"

const LEVEL = ["bilmiyor", "temel", "iyi", "uzman"], endOf = (x) => x.w + x.n - 1, span = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i)
/** Kişinin en dolu haftası, iş eklenince ya da çıkınca (add: yüzde) */
const peak = (D, p, [a, b], add = 0) => Math.max(...span(a, b).map((w) => { const c = D.cell(p, w); return (c.load + c.away + add) / c.base }))
/** Bu işi kim alabilir: becerisi olanlar; haftasına sığan ve işi iyi bilen önce */
const heirs = (D, x, part) => TEAM.filter((t) => t.id !== x.p && t.skills[x.skill]).map((t) => ({ p: t.id, level: t.skills[x.skill], was: peak(D, t.id, part), v: peak(D, t.id, part, x.pct) })).sort((a, b) => (b.v <= FULL) - (a.v <= FULL) || (a.v <= FULL ? b.level - a.level || a.v - b.v : a.v - b.v))
/** Çubuklar üst üste gelmesin: yer bulamayan alt sıraya iner, aynı proje aynı sırada kalır */
function lanesOf(segs) {
  const out = []
  for (const x of [...segs].sort((a, b) => a.w - b.w || b.pct - a.pct)) { const fit = (l) => endOf(l.at(-1)) < x.w, l = out.find((q) => q.at(-1).pr === x.pr && fit(q)) ?? out.find(fit); if (l) l.push(x); else out.push([x]) }
  return out
}

export function Assign({ D, rows }) {
  const { query } = useRoute(HOME), one = MEMBER.has(query.kisi) ? query.kisi : null, lit = PROJECT.has(query.proje) ? query.proje : null, { from, n, weeks, nav } = useWeeks()
  const [flip, setFlip] = useState({}), [held, setHeld] = useState(null), act = useRef(null), skip = useRef(false), box = useRef(null), onIt = (p) => lit && D.segsOf(p.id).some((x) => x.pr === lit && endOf(x) >= 0)
  const order = [...rows].sort((a, b) => (b.squeeze?.over ?? 0) - (a.squeeze?.over ?? 0) || b.occupancy - a.occupancy), top = order.filter((p) => p.id === one || onIt(p) || (!lit && p.bulges.length)), [rest, more] = useFew(order.filter((p) => !top.includes(p)), 8, "kişi"), open = (p) => flip[p.id] ?? top.includes(p), lost = D.openSegs().filter((x) => endOf(x) >= from && x.w < from + n && (!lit || x.pr === lit)), plan = useMemo(() => balance(D.s), [D])
  useEffect(() => { if (one) box.current?.querySelector(`[data-kisi="${one}"]`)?.scrollIntoView({ block: "center" }) }, [one])

  // ── Sürükleme: yatayda hafta, başka kişinin üstünde devir. Parmakla sürüklemek sayfayı kaydırır, orada dokunmak yeter ──
  const stop = () => { act.current = null; setHeld(null) }
  const down = (x) => (e) => { const part = movable(x); skip.current = false; if (e.button || e.pointerType === "touch" || !part) return; hideTip(); act.current = { x, part, sx: e.clientX, sy: e.clientY, px: e.currentTarget.parentElement.clientWidth / n, who: new Map(heirs(D, x, part).map((h) => [h.p, h])) }; e.currentTarget.setPointerCapture(e.pointerId) }
  const move = (e) => {
    const a = act.current
    if (!a || (!a.on && Math.hypot(e.clientX - a.sx, e.clientY - a.sy) < 6)) return
    a.on = skip.current = true
    const el = document.elementsFromPoint(e.clientX, e.clientY).map((q) => q.closest("[data-kisi]")).find(Boolean), to = el?.dataset.kisi ?? a.x.p, by = to === a.x.p ? clamp(Math.round((e.clientX - a.sx) / a.px), -a.part[0], LAST - a.part[1]) : 0
    setHeld({ x: a.x, who: a.who, to, by, cx: e.clientX, cy: e.clientY })
  }
  const up = () => { const q = held; stop(); if (q && (q.to === q.x.p ? q.by !== 0 : q.who.has(q.to))) { actions.move(q.x.id, q.to === q.x.p ? { by: q.by } : { to: q.to }); if (q.to !== q.x.p) setFlip((f) => ({ ...f, [q.to]: true })) } }
  useEffect(() => { if (!held) return undefined; const f = (e) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); stop() } }; document.addEventListener("keydown", f, true); return () => document.removeEventListener("keydown", f, true) }, [!!held])
  const bar = (x) => { const a = Math.max(x.w, from), b = Math.min(endOf(x), from + n - 1), by = held?.x.id === x.id && held.to === x.p ? held.by : 0, can = !!movable(x); return <button key={x.id} type="button" className="pa-cubuk" data-solgun={(lit && x.pr !== lit) || undefined} data-elde={held?.x.id === x.id || undefined} data-sol={x.w < from || undefined} data-sag={endOf(x) >= from + n || undefined} style={{ "--yarn": yarn(x.pr), left: `${((a - from + by) / n) * 100}%`, width: `${((b - a + 1) / n) * 100}%` }}
    aria-label={`${PROJECT.get(x.pr).name}, ${SKILLS[x.skill]}, %${x.pct}, ${when(x.w * 7)} – ${when(endOf(x) * 7 + 4)}${can ? ". Devretmek için bas" : ""}`} data-tip={held ? undefined : `${PROJECT.get(x.pr).name}, ${SKILLS[x.skill]}: haftanın %${x.pct} kadarı, ${when(x.w * 7)} – ${when(endOf(x) * 7 + 4)}`}
    onPointerDown={down(x)} onPointerMove={move} onPointerUp={up} onPointerCancel={stop} onClick={() => !skip.current && openLens({ is: x.id })}><span>{PROJECT.get(x.pr).name}</span><small>%{x.pct}</small></button> }
  const strip = (segs) => <div className="pa-serit">{lanesOf(segs.filter((x) => endOf(x) >= from && x.w < from + n)).map((l, i) => <div key={i}>{l.map(bar)}</div>)}</div>
  const block = (p) => { const on = open(p), h = held?.who.get(p.id), self = held?.x.p === p.id, flipIt = () => setFlip((f) => ({ ...f, [p.id]: !on })); return (
    <section key={p.id} className="pa-kisi" data-kisi={p.id} data-acik={on || undefined} data-light={`kisi-${p.id}`} data-al={!held || self ? undefined : !h ? "yok" : h.v > FULL ? "dolu" : "iyi"} data-ust={(held && held.to === p.id && !self && h) || undefined}>
      <div className="pa-ad"><Button size="sm" kind="ghost" icon={ArrowDown01Icon} aria-expanded={on} aria-label={`${p.first}: işlerini ${on ? "kapat" : "aç"}`} onClick={flipIt} />
        <Who id={p.id} s={34} sub={held && !self ? (h ? <span className="pa-fark">{pct(h.was)} → <b data-t={h.v > FULL ? "kotu" : "iyi"}>{pct(h.v)}</b></span> : "bu işi bilmiyor") : squeezeOut(p, weeks) ?? `${pct(p.occupancy)} dolu`} /></div>
      <div>
        <button type="button" className="pa-haftalar" tabIndex={-1} aria-hidden="true" onClick={flipIt}>{weeks.map((w) => { const c = D.cell(p.id, w), over = c.v > FULL; return <i key={w} data-t={over ? "asan" : c.away > 0 && c.away >= c.load ? "izin" : undefined} style={{ "--r": heat(c.v) }} data-tip={`${p.first}, ${when(w * 7)} haftası: ${pct(c.v)} dolu${c.away ? ", izinli" : ""}`}>{over && pct(c.v)}</i> })}</button>
        {on && strip(D.segsOf(p.id))}
      </div>
    </section>) }
  const x = D.seg(query.is), q = held && { h: held.who.get(held.to), self: held.to === held.x.p }
  return <>
    <Card light="tezgah" className="pa-kart" name={lit ? `${PROJECT.get(lit).name}: kim ne yapıyor?` : "Kim ne yapıyor?"} side={<>{lit && <Only onClear={() => setQuery({ proje: null })}>Yalnız bu proje</Only>}{nav}<Button size="sm" kind="ink" icon={LayerAddIcon} data-light="dengele" disabled={!plan.moves.length} onClick={() => openLens({ denge: 1 })}>Dengele</Button></>}>
      <div ref={box} className="pa-tablo" style={{ "--n": n }} data-tut={held ? "" : undefined}>
        <div className="pa-bas"><span /><div>{weeks.map((w, i) => { const [m, d] = weekLabel(w, i); return <span key={w} data-on={w === 0 || undefined}><small>{m}</small>{d}</span> })}</div></div>
        {lost.length > 0 && <section className="pa-kisi" data-acik="" data-sahipsiz=""><div className="pa-ad"><i className="pa-bosyuz">?</i><span className="pj-iki"><b>Sahipsiz iş</b><small>{num(lost.length)} iş kişi bekliyor</small></span></div><div>{strip(lost)}</div></section>}
        {top.length > 0 && <h4 className="pa-grup">{lit ? "Bu projede çalışanlar" : one && !top.some((p) => p.bulges.length) ? "Seçtiğin kişi" : "Sıkışanlar"}</h4>}{top.map(block)}
        {rest.length > 0 && <h4 className="pa-grup">{top.length ? "Diğerleri" : "Kimse sıkışmıyor"}</h4>}{rest.map(block)}{more}
      </div>
      <footer className="fv-foot"><Key items={[["Rahat", "kutu", "var(--pj-y1)"], ["Dolu", "kutu", "var(--pj-y4)"], ["Payını aşan", "kutu", "var(--pj-over)"], ["İzin", "tarama", "var(--fv-rest)"]]} /><span className="pa-ipucu">Çubuğa bas ya da başka kişiye sürükle</span></footer>
    </Card>
    {x && <HandOver key={x.id} D={D} x={x} onGive={(p) => setFlip((f) => ({ ...f, [p]: true }))} />}
    {query.denge && plan.moves.length > 0 && <BalanceLens D={D} plan={plan} onClose={closeLens} />}
    {held && createPortal(<div data-ty-app={floatApp()} className="ty-float pa-elde">
      <div className="pa-tutulan" style={{ left: held.cx, top: held.cy, "--yarn": yarn(held.x.pr) }}><b>{PROJECT.get(held.x.pr).name}</b><small data-t={q.h && q.h.v > FULL ? "kotu" : undefined}>{q.self ? (held.by ? `${Math.abs(held.by)} hafta ${held.by > 0 ? "sonraya" : "öne"}` : "Bir kişinin üstüne bırak") : q.h ? `${MEMBER.get(held.to).first} ${pct(q.h.v)} dolar` : `${MEMBER.get(held.to).first} bu işi bilmiyor`}</small></div>
      <div className="pa-birak">{[...held.who.values()].slice(0, 4).map((h) => <div key={h.p} data-kisi={h.p} data-ust={held.to === h.p || undefined}><Face name={MEMBER.get(h.p).name} photo={MEMBER.get(h.p).photo} size={34} tip={false} /><span className="pj-iki"><b>{MEMBER.get(h.p).first}</b><small className="pa-fark">{pct(h.was)} → <b data-t={h.v > FULL ? "kotu" : "iyi"}>{pct(h.v)}</b></small></span></div>)}</div>
    </div>, document.body)}
  </>
}

/** Haftaların önceki ve sonraki hâli: dolu sütun yenisi, taralı kısım kalkan iş */
function Change({ D, p, part, add }) {
  const a = clamp(part[0] - 2, 0, LAST - 9), ws = span(a, a + 9), top = 1.6, rows = ws.map((w) => { const c = D.cell(p, w), v = c.v; return { w, v, z: w >= part[0] && w <= part[1] ? v + add / c.base : v } }), was = peak(D, p, part), now = peak(D, p, part, add)
  return <div className="pa-degis"><span className="pa-degis-ad"><Face name={MEMBER.get(p).name} photo={MEMBER.get(p).photo} size={28} tip={false} /><b>{MEMBER.get(p).first}</b></span>
    <strong><span data-t={was > FULL ? "kotu" : undefined}>{pct(was)}</span> → <b data-t={now > FULL ? "kotu" : "iyi"}>{pct(now)}</b></strong>
    <span className="pa-mini" style={{ "--tavan": `${(1 / top) * 100}%` }} role="img" aria-label={`En dolu hafta ${pct(was)}, sonra ${pct(now)}`}>{rows.map((r) => <i key={r.w} data-tip={`${when(r.w * 7)} haftası: ${pct(r.v)}${r.z !== r.v ? ` → ${pct(r.z)}` : ""}`}><u data-t={r.z > FULL ? "kotu" : undefined} data-on={r.z !== r.v || undefined} style={{ height: `${(Math.min(top, r.z) / top) * 100}%` }} />{r.z < r.v && <s style={{ bottom: `${(r.z / top) * 100}%`, height: `${((Math.min(top, r.v) - r.z) / top) * 100}%` }} />}</i>)}</span>
    <small>{when(ws[0] * 7)} – {when(ws.at(-1) * 7 + 4)}</small></div>
}
/** Çubuğun merceği: kime devredilsin? Önerilen kişi en üstte; seçtikçe iki kişinin haftaları değişir */
function HandOver({ D, x, onGive }) {
  const full = movable(x), bulge = x.p && full && D.bulgesOf(x.p).find((b) => b.w1 >= full[0] && b.w0 <= full[1]), tight = bulge && [Math.max(full[0], bulge.w0), Math.min(full[1], bulge.w1)], some = tight && tight[1] - tight[0] < full[1] - full[0], [all, setAll] = useState(!some), part = all ? full : tight
  const list = useMemo(() => (full ? heirs(D, x, part) : []), [D, x, all]), [few, more] = useFew(list, 5, "kişi"), [sel, setSel] = useState(null), to = list.find((h) => h.p === sel) ?? list[0], close = closeLens, P = PROJECT.get(x.pr), weeks = (r) => `${num(r[1] - r[0] + 1)} hafta`
  const give = () => { close(); actions.move(x.id, { to: to.p, part }); onGive(to.p) }, slide = (by) => { close(); actions.move(x.id, { by }) }
  return <Lens open id={x.id} onClose={close} width="27rem" title={P.name} sub={`${x.p ? MEMBER.get(x.p).first : "Sahipsiz"}, haftanın %${x.pct} kadarı, ${when(x.w * 7)} – ${when(endOf(x) * 7 + 4)}`} mark={<Swatch id={x.pr} size={44} />}
    foot={<><Button onClick={() => openProject(x.pr, "ekip")}>Projeyi aç</Button><span style={{ flex: 1 }} /><Button kind="ink" disabled={!to} onClick={give}>{to ? `${MEMBER.get(to.p).first} devralsın` : "Devret"}</Button></>}>
    {!full ? <p className="fw-bos">Bu iş bitti, devredilecek haftası kalmadı</p> : <>
      {to && <div className="pa-ikili" style={{ "--n": x.p ? 2 : 1 }}>{x.p && <Change D={D} p={x.p} part={part} add={-x.pct} />}<Change D={D} p={to.p} part={part} add={x.pct} /></div>}
      {some && <Segmented label="Hangi haftalar?" value={all ? "hepsi" : "sikisan"} onChange={(v) => setAll(v === "hepsi")} options={[{ id: "sikisan", label: `Sıkışan ${weeks(tight)}` }, { id: "hepsi", label: `Hepsi, ${weeks(full)}` }]} />}
      <section className="pa-kime"><h4>Kime devredilsin?{list[0]?.v > FULL && <small>uygun herkes dolu</small>}</h4>
        {list.length ? <div role="radiogroup" aria-label="Kime devredilsin?">{few.map((h, i) => <button key={h.p} type="button" role="radio" aria-checked={to.p === h.p} onClick={() => setSel(h.p)}><Face name={MEMBER.get(h.p).name} photo={MEMBER.get(h.p).photo} size={34} tip={false} /><span className="pj-iki"><b>{MEMBER.get(h.p).name}{i === 0 && h.v <= FULL && <em>Öneri</em>}</b><small>{SKILLS[x.skill]}, {LEVEL[h.level]}</small></span><span className="pa-fark">{pct(h.was)} → <b data-t={h.v > FULL ? "kotu" : "iyi"}>{pct(h.v)}</b></span></button>)}{more}</div> : <p className="fw-bos">Bu beceride başka kimse yok</p>}</section>
      {x.p && <section className="pa-kime"><h4>Ya da haftasını kaydır</h4><div className="pa-kaydir"><Button icon={ArrowLeft01Icon} disabled={full[0] < 1} onClick={() => slide(-1)}>1 hafta öne</Button><Button icon={ArrowRight01Icon} disabled={full[1] >= LAST} onClick={() => slide(1)}>1 hafta sonraya</Button></div></section>}
    </>}
  </Lens>
}
