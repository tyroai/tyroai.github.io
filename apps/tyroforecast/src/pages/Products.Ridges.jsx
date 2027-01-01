// Sıradağ: 21 sırt, bir küre. İmleç ya da küre hangi sırttaysa öndekiler eğilir, o sırt ışığıyla öne çıkar.
import { memo, useEffect, useLayoutEffect, useMemo, useRef } from "react"
import { Icon, day, hideTip, lightTarget, month, pct, showTip, slug, tipBox, useSize, useTheme } from "@tyro/ui"
import { ALL, N, REGIONS, aheadOf, fmt, notches, signed } from "../state/index.js"
import { iconOf } from "../ufuk/Stones.jsx"
import { paletteOf } from "../ufuk/paint.js"
import { BACK, createRange, ridgeOf, rise } from "./Products.scene.js"

export function Ridges({ w, rows, unit, months, region, cell, onCell, onOpen, onRegion, place, lens, sort, measure, phone }) {
  const [ref, { w: W, h: H }] = useSize(), cv = useRef(null), scene = useRef(null), list = useRef(null), knob = useRef(null), drag = useRef(null), [theme] = useTheme(), ahead = aheadOf(months), back = Math.min(44, Math.max(14, Math.round(ahead * (phone ? 0.64 : 0.62))))
  const short = phone && H > 0 && H < 640, pad = useMemo(() => (phone ? { l: 112, r: 14, top: short ? 172 : 196, bottom: short ? 180 : 188 } : { l: 216, r: 92, top: 218, bottom: 116 }), [phone, short]), right = lens && !phone ? 420 : 0, f = fmt(unit), focus = cell?.code ?? null
  // Kabartma: kot son 13 haftanın farkı, parselin genişliği bölgenin satışı (dar ekranda dokunulacak kadar yer kalsın diye yumuşatılır)
  const ridges = useMemo(() => { const g = w.grid(unit, months), by = new Map(); for (const x of g) { if (!by.has(x.code)) by.set(x.code, []); by.get(x.code).push(x) } return rows.map((r) => { const parts = by.get(r.code), mean = parts.reduce((s, x) => s + x.value, 0) / parts.length; return { ...r, parts: parts.map((x) => ({ ...x, h: rise(x.pulse), share: x.value / mean / parts.length, off: region && region !== x.region })) } }) }, [w, rows, unit, months, region])
  const cols = useMemo(() => { const v = REGIONS.map((r) => w.sums({ region: r }, unit, months).mid), all = v.reduce((a, b) => a + b, 0), k = phone ? 0.3 : 0.55; return v.map((x) => (x / all) * k + (1 - k) / v.length) }, [w, unit, months, phone])
  const worstOf = (r) => r.parts.filter((x) => !x.off).reduce((a, b) => (b.pulse < a.pulse ? b : a)), rest = useMemo(() => { const all = ridges.filter((r) => !r.out).flatMap((r) => r.parts.filter((x) => !x.off)), x = all.reduce((a, b) => ((sort === "buyuyen" ? b.pulse > a.pulse : b.pulse < a.pulse) ? b : a), all[0]); return x && { code: x.code, region: x.region } }, [ridges, sort])
  const live = useRef({}); live.current = { rows: ridges, unit, region, w, f, place, focus, room: phone ? 10.8 : 12.6 }

  useLayoutEffect(() => {
    const s = createRange(cv.current, { onPlace({ orb, rows: rs }) {
      if (knob.current) knob.current.style.transform = `translate(${orb.x - 24}px, ${orb.y - 24}px)`
      // Öndeki ad yerini alır, arkada sığmayan çekilir; seçili sırtın adı hep görünür, dibindekiler ona yer açar
      const { room, focus: on } = live.current, at = rs.find((r) => r.code === on); let front = Infinity
      if (list.current) for (const r of [...rs].sort((a, b) => a.rank - b.rank)) { const el = list.current.querySelector(`[data-code="${r.code}"]`), d = rs.length > 1 ? r.rank / (rs.length - 1) : 0, need = room - 1.7 * d, tight = r !== at && (front - r.y.x < need || (!!at && Math.abs(at.y.x - r.y.x) < need)); if (!tight) front = r.y.x; if (el) { el.style.transform = `translateY(${r.y.x}px)`; el.style.setProperty("--d", d.toFixed(3)); el.toggleAttribute("data-tight", tight) } }
    } })
    s.worst((code) => { const r = live.current.rows.find((x) => x.code === code); return r && worstOf(r).region }); scene.current = s
    return () => { s.stop(); hideTip() }
  }, []) // eslint-disable-line
  useLayoutEffect(() => { scene.current.set({ c: paletteOf(cv.current, theme), dark: theme === "dark", pad, cols, to: { back, ahead, right, face: place ? 1 : 0, mist: sort === "belirsiz" ? 1 : 0 } }) }, [theme, pad, cols, back, ahead, right, sort, place])
  useLayoutEffect(() => { scene.current.set({ w, rows: ridges, unit, region, rest }) }, [w, ridges, unit, region, rest])
  useLayoutEffect(() => { if (W && H) scene.current.size(W, H) }, [W, H])
  useEffect(() => { scene.current.point(cell?.code, cell?.region) }, [cell?.code, cell?.region])
  // TYRO bir sırta ya da hücreye ışık tutarken orası kendiliğinden öne çıkar
  useEffect(() => {
    const box = (code, reg) => () => { const b = ref.current?.getBoundingClientRect(), s = scene.current; if (!b?.width || !s) return null; if (reg || !place) s.light(code, reg); const q = s.spot(code, reg); return q && { left: b.left + q.left, top: b.top + q.top, width: reg ? q.width : place ? pad.l - 30 : q.width, height: q.height } }
    const off = rows.flatMap((r) => [lightTarget(`urun-${r.code}`, box(r.code)), ...(place ? REGIONS.map((reg) => lightTarget(`hucre-${r.code}-${slug(reg)}`, box(r.code, reg))) : [])])
    return () => off.forEach((x) => x())
  }, [rows, place]) // eslint-disable-line

  const tip = (to, px) => {
    const { w: u, unit: k, region: z, f: q, rows: rs, place: p } = live.current, s = scene.current, j = s.weekAt(px), i = N - BACK + j, r = rs.find((x) => x.code === to?.code), b = ref.current.getBoundingClientRect()
    if (p) { const c = r?.parts.find((x) => x.region === to.region); if (!c) { hideTip(); return } const at = s.spot(to.code, to.region); showTip(b.left + at.left + at.width / 2, b.top + at.top - 46, tipBox(`${r.name}, ${c.region}`, [["Son 13 hafta", signed(c.pulse, 0), c.pulse < 0 ? "var(--ty-ink)" : "var(--ty-light)"], ["Beklenen", q(c.value)], ["Ürün içinde", pct(c.share)]])); return }
    if (!r || i < N - back || i > N + ahead - 1 || px < pad.l * 0.7 || px > W - pad.r - right) { hideTip(); return }
    const d = ridgeOf(u, { code: r.code, region: z }, k), c = s.crest(r.code, s.xs().x(j))
    showTip(b.left + c.x, b.top + c.y - 6, tipBox(`${day(ALL[i])} haftası`, [[i < N ? "Satış" : "Beklenen", q(d.v[j] * d.mean), i < N ? "var(--ty-ink)" : "var(--ty-light)"], ...(i >= N ? [["Aralık", `${q(d.lo[j - BACK] * d.mean)} – ${q(d.hi[j - BACK] * d.mean)}`]] : []), ["Geçen yıl", q(d.last[j] * d.mean)]]))
  }
  const local = (e) => { const b = ref.current.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top] }
  const choose = (to, px) => { onCell(to); if (to && px != null) tip(to, px); else hideTip() }
  const move = (e) => {
    const [x, y] = local(e), s = scene.current, o = knob.current.getBoundingClientRect(), d = drag.current
    s.look(Math.max(-1, Math.min(1, (e.clientX - o.left - 24) / 240)), Math.max(-1, Math.min(1, (e.clientY - o.top - 24) / 200)))
    if (d) { d.moved ||= Math.hypot(e.clientX - d.x, e.clientY - d.y) > 5; if (!d.moved) return; if (d.knob) { const code = s.order()[s.rankAt(y)], q = s.xs().cell(x); choose(code ? { code, region: place ? REGIONS[Math.max(0, Math.min(REGIONS.length - 1, q))] : undefined } : null) } else choose(s.hit(x, y), x); return }
    if (e.pointerType === "touch" || e.target.closest?.(".ur-knob, .ur-regions")) return
    const named = e.target.closest?.("[data-code]")?.dataset.code; if (named) choose({ code: named }); else choose(s.hit(x, y), x)
  }
  const down = (e) => {
    if (e.button || e.target.closest?.(".ur-regions")) return
    const k = !!e.target.closest?.(".ur-knob"), touch = e.pointerType === "touch", to = k ? null : scene.current.hit(...local(e))
    if (e.target.closest?.("[data-code]") && !touch) return
    drag.current = { x: e.clientX, y: e.clientY, knob: k, touch, again: touch && to && cell?.code === to.code && cell?.region === to.region }; if (k || touch) e.currentTarget.setPointerCapture(e.pointerId); if (touch && !k) choose(to, local(e)[0])
  }
  const up = (e) => { const d = drag.current; drag.current = null; if (!d) return; if (!d.moved) { const to = d.knob ? cell : scene.current.hit(...local(e)); if (to && (d.knob || !d.touch || d.again)) { hideTip(); onOpen(to.code, to.region) } } if (d.touch) setTimeout(hideTip, 1400) }
  const walk = (e) => {
    const order = scene.current.order(), now = cell ?? (place ? rest : null), i = now ? order.indexOf(now.code) : order.length, to = { ArrowUp: i + 1, ArrowDown: i - 1, PageUp: i + 5, PageDown: i - 5, Home: 0, End: order.length - 1 }[e.key], side = place && { ArrowLeft: -1, ArrowRight: 1 }[e.key]
    if (to === undefined && !side) { if (e.key === "Enter" && now) { e.preventDefault(); onOpen(now.code, now.region) } return }
    const code = side ? now.code : order[Math.max(0, Math.min(order.length - 1, to))], had = now?.region ?? (place ? worstOf(ridges.find((r) => r.code === code)).region : undefined), reg = side ? REGIONS[Math.max(0, Math.min(REGIONS.length - 1, REGIONS.indexOf(had) + side))] : had
    e.preventDefault(); e.stopPropagation(); onCell({ code, region: reg }); if (place) setTimeout(() => tip({ code, region: reg }), 260)
  }

  return (
    <div ref={ref} className="ur-range" style={{ "--l": `${pad.l}px`, "--r": `${right}px` }} onPointerMove={move} onPointerDown={down} onPointerUp={up} onPointerCancel={() => { drag.current = null }} onPointerLeave={(e) => { if (!drag.current && e.pointerType !== "touch") choose(null) }}>
      <canvas ref={cv} aria-hidden="true" />
      <Names ref={list} rows={rows} measure={measure} focus={focus} phone={phone} onFocus={(code) => onCell({ code })} onOpen={onOpen} onKey={walk} />
      <button ref={knob} type="button" className="ur-knob" role="slider" aria-orientation="vertical" aria-label="Sıradağda yürü" aria-valuemin={1} aria-valuemax={rows.length} aria-valuenow={focus ? rows.findIndex((r) => r.code === focus) + 1 : rows.length} aria-valuetext={[rows.find((r) => r.code === focus)?.name ?? "Hepsi", cell?.region].filter(Boolean).join(", ")} data-tip={focus || phone ? undefined : place ? "En sert düşüş burada" : "Sırtların arasında yürüt"} onKeyDown={walk} onBlur={hideTip} />
      {W > 0 && (place ? (
        <div className="ur-regions" style={{ left: pad.l + 6, top: H - pad.bottom + 8, width: W - pad.l - pad.r - right - 10, gridTemplateColumns: cols.map((v) => `minmax(0, ${v}fr)`).join(" ") }}>
          {REGIONS.map((r) => <button key={r} type="button" aria-pressed={region === r} data-on={cell?.region === r || undefined} aria-label={r} data-tip={`${r} · ${f(w.sums({ region: r }, unit, months).mid)}`} onClick={() => onRegion(r)}>{(W - pad.l - pad.r - right < 620 ? TINY : SHORT)[r] ?? r}</button>)}
        </div>) : <Axis W={W} H={H} pad={pad} back={back} ahead={ahead} right={right} phone={phone} />)}
    </div>
  )
}
const SHORT = { "Güneydoğu Anadolu": "Güneydoğu", "Doğu Anadolu": "Doğu" }, TINY = { Marmara: "Mar", Ege: "Ege", Akdeniz: "Akd", "İç Anadolu": "İç", Karadeniz: "Kar", "Doğu Anadolu": "Doğu", "Güneydoğu Anadolu": "GD" }
/** Dar ekranda adın ayırt eden kısmı: Akrilik Dış Cephe Boyası → Akrilik Dış Cephe */
const TIGHT = { "Tavan Boyası": "Tavan Boyası", "Kendinden Yayılan Şap": "Yayılan Şap", "Su Bazlı Ahşap Verniği": "Ahşap Verniği" }
const shortName = (s) => TIGHT[s] ?? s.replace(/ (Boyası|Kaplaması|Dolgusu|Esaslı|Yalıtım)(?= |$)/g, "").replace(/(Seramik|Esnek|Fayans|Epoksi) Yapıştırıcı(sı)?/, "$1")
const Names = memo(({ ref, rows, measure, focus, phone, onFocus, onOpen, onKey }) => (
  <div ref={ref} className="ur-names" role="list" aria-label="Ürünler" data-focus={focus ? "" : undefined}>
    {rows.map((r) => (
      <button key={r.code} type="button" role="listitem" data-code={r.code} data-on={focus === r.code || undefined} data-out={r.out || undefined} aria-label={r.name} onFocus={(e) => e.currentTarget.matches(":focus-visible") && onFocus(r.code)} onClick={() => onOpen(r.code)}
        onKeyDown={(e) => { const d = { ArrowUp: 1, ArrowDown: -1 }[e.key]; if (d) { const next = rows[rows.findIndex((x) => x.code === r.code) + d]; e.preventDefault(); e.stopPropagation(); if (next) e.currentTarget.parentNode.querySelector(`[data-code="${next.code}"]`).focus() } else if (e.key !== "Enter" && e.key !== " " && e.key !== "Tab" && e.key !== "Escape") onKey(e) }}>
        <span>{phone ? shortName(r.name) : r.name}</span><em>{measure(r)}</em>
      </button>))}
  </div>
))
/** Aylar ve bayramlar: bayram bütün sırtlarda aynı yerde vadi açar */
function Axis({ W, H, pad, back, ahead, right, phone }) {
  if (!W) return null
  const l = pad.l * 0.62, r = W - pad.r * 0.55 - right, per = (r - l) / (back + ahead), ox = l + back * per, every = per * 4.345 > 38 ? 1 : per * 4.345 > 20 ? 2 : 3, x = (i) => ox + (i - N) * per, seen = (p) => p > pad.l + 4 && p < r - 26, marks = []
  for (let i = N - back; i < N + ahead; i++) { const d = ALL[i]; if (d && d.getDate() <= 7 && d.getMonth() % every === 0 && seen(x(i + 0.5))) marks.push({ d, x: x(i + 0.5) }) }
  const days = [...new Set(marks.map((m) => m.d.getFullYear()))].flatMap((y) => notches(y)).map((s) => ({ ...s, x: x(s.week + s.len / 2) })).filter((s) => seen(s.x) && (!phone || s.key !== "bayram"))
  return (
    <div className="ur-axis" style={{ top: H - pad.bottom + 8 }}>
      {marks.map((m) => <span key={+m.d} data-year={m.d.getMonth() === 0 || undefined} style={{ left: m.x }}>{m.d.getMonth() === 0 ? m.d.getFullYear() : month(m.d)}</span>)}
      {days.map((s) => <i key={s.id} data-tip={`${s.label}, ${day(s.from)}`} style={{ left: s.x }}><Icon of={iconOf({ stone: s })} size={12} weight={1.8} /></i>)}
    </div>
  )
}
