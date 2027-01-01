// Gerçek ağaç: soldan sağa dal dal açılır. Dalın kalınlığı altındaki kişi sayısıdır. Sürükle: kişi başka birine bağlanır.
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import ArrowDataTransferHorizontalIcon from "@hugeicons/core-free-icons/ArrowDataTransferHorizontalIcon"
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon"
import FullScreenIcon from "@hugeicons/core-free-icons/FullScreenIcon"
import MinusSignIcon from "@hugeicons/core-free-icons/MinusSignIcon"
import PlusSignIcon from "@hugeicons/core-free-icons/PlusSignIcon"
import { Button, clamp, Face, Find, go, Icon, Pop, useSize } from "@tyro/ui"
import { canMove, chain, moveTo, reports, root, say, teamSize, userOf, users, useSel, view } from "@/state/index.js"
import { finder, setQuery } from "@/state/route.js"
import { toWhom } from "@/state/words.js"

const W = 216, H = 42, ROW = 50, GAP = 92, START = ["k2", "k3"]
/** Görünen düğümler ve dallar: yaprak bir satır, yönetici ekibinin ortasında */
function layout(open) {
  const nodes = [], links = []
  let row = 0
  const put = (u, d) => {
    const kids = open.has(u.id) ? reports(u.id) : [], first = row, at = kids.map((k) => put(k, d + 1))
    const y = at.length ? (at[0].y + at[at.length - 1].y) / 2 : (row++ * ROW)
    const n = { u, d, x: d * (W + GAP), y, kids: reports(u.id).length, open: kids.length > 0, team: teamSize(u.id) }
    nodes.push(n); at.forEach((k) => links.push({ id: k.u.id, a: n, b: k })); void first
    return n
  }
  const top = root()
  if (top) put(top, 0)
  return { nodes, links, w: Math.max(...nodes.map((n) => n.x)) + W, h: row * ROW }
}
const thick = (n) => 1.6 + Math.sqrt(n) * 1.35

export function Tree({ pick, onMove }) {
  const all = useSel(users), kept = view.use((v) => v.open), open = useMemo(() => new Set(kept ?? START), [kept])
  const [ref, { w, h }] = useSize(), [cam, setCam] = useState(null), [drag, setDrag] = useState(null), [q, setQ] = useState(""), find = useRef(null), box = useRef(null)
  const t = useMemo(() => layout(open), [open, all]), path = useMemo(() => new Set(pick ? chain(pick).map((u) => u.id) : []), [pick, all]), at = pick && t.nodes.find((n) => n.u.id === pick)
  const k = cam?.k ?? 1

  /** En: açılan dalın tomurcuğuna da yer kalır; sığıyorsa ortalanır */
  const wide = t.w + 74, place = useCallback((z) => ({ k: z, x: Math.max(28, (w - wide * z) / 2), y: Math.max(22, (h - t.h * z) / 2) }), [w, h, wide, t.h])
  const fit = useCallback(() => w && h && setCam(place(clamp(Math.min((w - 56) / wide, (h - 44) / t.h), 0.5, 1))), [w, h, wide, t.h, place])
  const see = useCallback((n, z = k) => setCam({ k: z, x: clamp(w * 0.42 - (n.x + W / 2) * z, Math.min(28, w - t.w * z - 28), 28), y: h * 0.5 - (n.y + H / 2) * z }), [w, h, k, t.w])
  const ready = useRef(false)
  useEffect(() => { if (w && h && !ready.current) { ready.current = true; if (at) see(at, 1); else if (w > 700) setCam(place(clamp((h - 44) / t.h, 0.92, 1))); else setCam({ k: 0.9, x: 12, y: 16 }) } }, [w, h]) // eslint-disable-line
  // Adresten ya da aramadan gelen kişi: dalı açılır, ortaya gelir
  useEffect(() => { if (!pick || !userOf(pick)) return; const need = chain(pick).slice(0, -1).map((u) => u.id).filter((id) => !open.has(id)); if (need.length) view.set((v) => ({ ...v, open: [...open, ...need] })) }, [pick]) // eslint-disable-line
  const wanted = useRef(null)
  useEffect(() => { if (wanted.current && w) { const n = t.nodes.find((x) => x.u.id === wanted.current); if (n) { wanted.current = null; see(n) } } }, [t, w]) // eslint-disable-line
  const reach = (id) => { setQ(""); wanted.current = id; setQuery({ kim: id }); if (t.nodes.some((x) => x.u.id === id)) { see(t.nodes.find((x) => x.u.id === id)); wanted.current = null } }

  // Açılan dal yerinde kalsın: düğmenin ekrandaki yeri değişmez
  const flip = (n) => { const next = open.has(n.u.id) ? [...open].filter((x) => x !== n.u.id) : [...open, n.u.id], to = layout(new Set(next)).nodes.find((x) => x.u.id === n.u.id); view.set((v) => ({ ...v, open: next })); const end = (to.x + 2 * W + GAP + 84) * k; setCam((c) => ({ ...c, x: to.open ? Math.min(c.x, w - 16 - end) : c.x, y: c.y + (n.y - to.y) * c.k })) }
  const zoom = (f, cx = w / 2, cy = h / 2) => setCam((c) => { const z = clamp(c.k * f, 0.4, 1.6), r = z / c.k; return { k: z, x: cx - (cx - c.x) * r, y: cy - (cy - c.y) * r } })
  useEffect(() => {
    const el = box.current
    if (!el) return undefined
    const wheel = (e) => { e.preventDefault(); const r = el.getBoundingClientRect(); if (e.ctrlKey || e.metaKey) zoom(Math.exp(-e.deltaY * 0.006), e.clientX - r.left, e.clientY - r.top); else setCam((c) => ({ ...c, x: c.x - e.deltaX, y: c.y - e.deltaY })) }
    el.addEventListener("wheel", wheel, { passive: false })
    return () => el.removeEventListener("wheel", wheel)
  }, [w, h]) // eslint-disable-line

  // ── Fare ve parmak: boşlukta gezinme, kişide taşıma ──
  const hand = useRef(null), wait = useRef(0)
  const down = (e) => { if (e.button > 0 || e.target.closest(".og-yuzen, .og-tomurcuk")) return; const el = e.target.closest("[data-kisi]"); hand.current = { x: e.clientX, y: e.clientY, cam, id: el?.dataset.kisi, moved: false }; if (!el) e.currentTarget.setPointerCapture(e.pointerId) }
  const move = (e) => {
    const g = hand.current
    if (!g) return
    const dx = e.clientX - g.x, dy = e.clientY - g.y
    if (!g.moved && Math.hypot(dx, dy) < 6) return
    if (!g.moved) { g.moved = true; e.currentTarget.setPointerCapture(e.pointerId) }
    if (!g.id || !userOf(g.id).bossId) { setCam({ ...g.cam, x: g.cam.x + dx, y: g.cam.y + dy }); return }
    const r = box.current.getBoundingClientRect(), px = (e.clientX - r.left - cam.x) / cam.k, py = (e.clientY - r.top - cam.y) / cam.k
    const n = t.nodes.find((x) => x.u.id !== g.id && px > x.x - 8 && px < x.x + W + 50 && py > x.y - 4 && py < x.y + H + 4), over = n?.u.id ?? null, ok = !!over && canMove(g.id, over)
    setDrag((d) => { if (d?.over !== over) { clearTimeout(wait.current); if (n && ok && !n.open && n.kids) wait.current = setTimeout(() => hand.current?.moved && flip(n), 650) } return { id: g.id, x: e.clientX - r.left, y: e.clientY - r.top, over, ok } })
  }
  const up = () => { const g = hand.current; hand.current = null; clearTimeout(wait.current); if (drag?.ok) { const u = userOf(drag.id), to = userOf(drag.over); say(`${u.first} artık ${toWhom(to.first)} bağlı`, moveTo([u.id], to.id)); if (!open.has(to.id)) view.set((v) => ({ ...v, open: [...open, to.id] })) } setDrag(null); if (g?.moved) { const stop = (e) => { e.stopPropagation(); e.preventDefault() }; addEventListener("click", stop, { capture: true, once: true }); setTimeout(() => removeEventListener("click", stop, true), 60) } }
  useEffect(() => { if (!drag && !pick) return undefined; const f = (e) => { if (e.key !== "Escape" || e.defaultPrevented || document.querySelector(".ty-pop, .ty-ask, .ty-lit")) return; if (hand.current) { hand.current = null; setDrag(null) } else setQuery({ kim: null }) }; addEventListener("keydown", f); return () => removeEventListener("keydown", f) }, [!!drag, pick]) // eslint-disable-line

  const hits = q.trim() ? all.filter((u) => finder(q)(u.name, u.title, u.unit)).slice(0, 6) : [], u = pick && userOf(pick)
  return (
    <section ref={(el) => { ref.current = el; box.current = el }} className="fv-kart og-sahne" data-light="sema" data-tut={drag ? "" : undefined} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { hand.current = null; setDrag(null) }}>
      {cam && <div className="og-dunya" data-canli={hand.current ? undefined : ""} style={{ transform: `translate(${cam.x}px, ${cam.y}px) scale(${cam.k})` }}>
        <svg width={t.w + 80} height={t.h + 20} aria-hidden="true">{[...t.links].sort((a, b) => path.has(a.id) - path.has(b.id)).map((l) => { const x1 = l.a.x + W, y1 = l.a.y + H / 2, x2 = l.b.x, y2 = l.b.y + H / 2, m = GAP * 0.52; return <path key={l.id} data-yol={path.has(l.id) || undefined} style={{ strokeWidth: thick(l.b.team), d: `path("M${x1} ${y1}C${x1 + m} ${y1} ${x2 - m} ${y2} ${x2} ${y2}")` }} d={`M${x1} ${y1}C${x1 + m} ${y1} ${x2 - m} ${y2} ${x2} ${y2}`} /> })}</svg>
        {t.nodes.map((n) => <div key={n.u.id} className="og-dugum" style={{ transform: `translate(${n.x}px, ${n.y}px)` }} data-yol={path.has(n.u.id) || undefined} data-sec={n.u.id === pick || undefined} data-hedef={drag?.over === n.u.id ? (drag.ok ? "evet" : "hayir") : undefined} data-tasinan={drag?.id === n.u.id || undefined} data-off={n.u.off || undefined} data-light={`dugum-${n.u.id}`}>
          <button type="button" data-kisi={n.u.id} className="og-kisi" aria-pressed={n.u.id === pick} onClick={() => setQuery({ kim: n.u.id === pick ? null : n.u.id })}><span className="og-yuz"><Face name={n.u.name} size={34} tip={false} />{n.u.live.length > 0 && <i data-tip="Şu an içinde" />}</span><span><b>{n.u.name}</b><small>{n.u.title}</small></span></button>
          {n.kids > 0 && <button type="button" className="og-tomurcuk" aria-expanded={n.open} aria-label={`${n.u.name}: ${n.kids} kişi bağlı`} data-tip={n.open ? "Dalı kapat" : `${n.kids} kişi bağlı${n.team > n.kids ? `, altında ${n.team}` : ""}`} onClick={() => flip(n)}>{n.open ? <Icon of={MinusSignIcon} size={14} weight={2.2} /> : <>{reports(n.u.id).slice(0, 2).map((r) => <Face key={r.id} name={r.name} size={22} tip={false} />)}<b>{n.team}</b></>}</button>}
        </div>)}
      </div>}
      {drag && <div className="og-hayalet" style={{ left: drag.x, top: drag.y }}><Face name={userOf(drag.id).name} size={30} tip={false} /><span>{userOf(drag.id).first}{drag.over && <small>{drag.ok ? `${toWhom(userOf(drag.over).first)} bağla` : "Buraya bağlanamaz"}</small>}</span></div>}
      <div className="og-yuzen og-ara" ref={find}><Find value={q} onChange={setQ} placeholder="Kişi bul" onKeyDown={(e) => { if (e.key === "Enter" && hits[0]) reach(hits[0].id) }} /></div>
      <Pop anchor={find} open={hits.length > 0} onClose={() => setQ("")} role="listbox" label="Kişiler" width={find.current?.offsetWidth}>{hits.map((x) => <button key={x.id} type="button" role="option" className="ty-opt" onClick={() => reach(x.id)}><Face name={x.name} size={24} tip={false} /><span>{x.name}</span><small>{x.unit}</small></button>)}</Pop>
      <div className="og-yuzen og-yakin"><Button kind="ghost" icon={MinusSignIcon} tip="Uzaklaş" onClick={() => zoom(0.8)} /><Button kind="ghost" icon={PlusSignIcon} tip="Yakınlaş" onClick={() => zoom(1.25)} /><Button kind="ghost" icon={FullScreenIcon} tip="Sığdır" onClick={fit} /></div>
      {u && !drag && <div className="og-yuzen og-secili" role="status"><Face name={u.name} size={38} tip={false} /><div><b>{u.name}</b><small>{u.bossId ? `${toWhom(userOf(u.bossId).first)} bağlı` : "En üstte"}{teamSize(u.id) > 0 && `, altında ${teamSize(u.id)} kişi`}</small></div>{u.bossId && <Button size="sm" icon={ArrowDataTransferHorizontalIcon} onClick={(e) => onMove({ id: u.id, el: e.currentTarget })}>Taşı</Button>}<Button size="sm" kind="ghost" onClick={() => go(`kullanicilar/${u.id}`)}>Sayfası</Button><Button size="sm" kind="ghost" icon={Cancel01Icon} aria-label="Seçimi bırak" onClick={() => setQuery({ kim: null })} /></div>}
    </section>
  )
}
