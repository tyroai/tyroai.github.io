// Mevsim: yıl bir çark, aileler halka. Tut ve çevir; seçilen haftanın ışığı o haftanın öne çıkan ürünlerine dağılır.
import "./Ufuk.css"
import "./Season.css"
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import Layers01Icon from "@hugeicons/core-free-icons/Layers01Icon"
import PauseIcon from "@hugeicons/core-free-icons/PauseIcon"
import PlayIcon from "@hugeicons/core-free-icons/PlayIcon"
import { Button, Delta, Dock, Empty, Hero, Icon, Num, Segmented, Stage, clamp, day, hideTip, lightTarget, month, pct, showTip, tipBox, useKeys, usePhone, useRoute, useSize, useTheme } from "@tyro/ui"
import { ALL, HERE, N, PRODUCTS, YEARS, fmt, notches, numOf, openProduct, rings, seriesOf, shortFamily, signed, slotWeek, usePlan, useScope, useSlim, useView, view } from "../state/index.js"
import { paletteOf } from "../ufuk/paint.js"
import { iconOf } from "../ufuk/Stones.jsx"
import { Scope } from "./Ufuk.Scope.jsx"
import { createWheel } from "./Season.wheel.js"

const mean = (a) => a.reduce((s, x) => s + x, 0) / (a.length || 1)
const lineOf = (w, sel, unit) => w.once(`cark${unit}${sel.code ?? ""}${sel.family ?? ""}${sel.region ?? ""}`, () => [...seriesOf(sel, unit).v, ...w.weekly(sel, unit)])
/** Haftanın satışı ve yılın ortalama haftasına oranı */
function weekOf(w, sel, unit, year, slot) { const i = slotWeek(year, slot); if (i === null) return null; const line = lineOf(w, sel, unit), own = Array.from({ length: 52 }, (_, s) => slotWeek(year, s)).filter((x) => x !== null).map((x) => line[x]); return { i, v: line[i], lift: line[i] / mean(own) - 1, ago: line[i - 52] } }
/** Haftanın kendi ortalamasına göre yeri, söz olarak */
const against = (lift) => `ortalama haftasının ${pct(Math.abs(lift), 0)} ${lift < 0 ? "altında" : "üstünde"}`
/** En oynak aile en dışta: içteki halkalar yuvarlak kalır, biçimi mevsim verir. Sıra veriden bir kez bulunur. */
let order
const orderOf = (all) => (order ??= [...all].sort((a, b) => swing(a) - swing(b)).map((r) => r.family))
const swing = (r) => { const v = r.byYear[HERE.year].filter((x) => x !== null), m = mean(v); return Math.sqrt(mean(v.map((x) => (x - m) ** 2))) / m }

export default function Season() {
  const w = usePlan(), [sel, setSel] = useScope(), { unit } = useView(), { query, go } = useRoute("ufuk"), phone = usePhone(), slim = useSlim(), [theme] = useTheme(), f = fmt(unit), { region, code } = sel, item = PRODUCTS.find((p) => p.code === code), family = sel.family ?? item?.family
  const first = () => { const y = clamp(YEARS.findIndex((q) => q.year === Number(query.yil)), -1, 9), i = y < 0 ? YEARS.findIndex((q) => q.year === HERE.year) : y, s = query.hafta != null ? clamp(Math.round(Number(query.hafta)) || 0, 0, 51) : HERE.slot; return i + (s + 0.5) / 52 }
  const [pos, setPos] = useState(first), yi = clamp(Math.floor(pos), 0, YEARS.length - 1), { year } = YEARS[yi], slot = clamp(Math.floor((pos - yi) * 52), 0, 51)
  const [hover, setHover] = useState(null), [hot, setHot] = useState(null), [playing, play] = useState(false), [stack, setStack] = useState(query.ustuste != null)
  const open = !slim && PRODUCTS.some((p) => p.code === query.mercek?.split(".")[0]), [ref, { w: W, h: H }] = useSize(), cv = useRef(null), wheel = useRef(null), dom = useRef(null), press = useRef(null), sent = useRef(0), shy = useRef({ r: 0, b: 0 }), born = useRef(false)
  // Dar sahne: çark üstte, liste altta; ay adları ve satırlar üst üste binmez. Kısa ekranda çark küçülür, o da yetmezse sayfa kayar (tuval yalnız çarkın boyunda)
  const tall = useMemo(() => window.innerHeight, [W]), R = slim && W ? Math.round(Math.min(W / 2 - 52, phone ? 168 : 250, Math.max(112, (tall - (phone ? 570 : 530)) / 2))) : 0, zone = R * 2 + 204 // eslint-disable-line

  const all = useMemo(() => rings(w, unit, region ? { region } : {}), [w, unit, region]), names = orderOf(all), list = useMemo(() => names.map((n) => all.find((r) => r.family === n)), [all, names])
  // Ölçülmemiş dilim (ufkun ötesi) bir önceki yılın biçimini tutar
  const shape = useCallback((r, y) => r.byYear[y].map((v, s) => v ?? r.byYear[y - 1]?.[s] ?? r.mean), [])
  const totals = useMemo(() => YEARS.map(({ year: y, ahead }) => { const sums = new Array(52).fill(0); list.forEach((r) => shape(r, y).forEach((v, s) => { sums[s] += v })); return { year: y, ahead: ahead && y >= HERE.year, v: sums } }), [list, shape]), max = useMemo(() => Math.max(...totals.flatMap((t) => t.v)), [totals])
  const now = weekOf(w, { family, region, code }, unit, year, slot), ahead = now ? now.i >= N : true, count = slim ? 5 : 7
  const top = useMemo(() => { const a = PRODUCTS.filter((p) => !family || p.family === family).map((p) => ({ ...p, ...weekOf(w, { code: p.code, region }, unit, year, slot) })).filter((p) => p.v != null).sort((x, y) => y.lift - x.lift).slice(0, count), big = Math.max(...a.map((p) => p.v)); return a.map((p) => ({ ...p, share: p.v / big })) }, [w, family, region, unit, year, slot, count])
  const marks = useMemo(() => (stack ? YEARS.map((y, i) => [y.year, i]) : [[year, 0]]).flatMap(([y, i]) => notches(y).map((q) => ({ ...q, ring: stack ? i : 0, k: y === year ? 1 : 0.45, on: y === year }))), [stack, year]), focus = hover ?? (family ? names.indexOf(family) : null), listX = Math.round(W - (open ? 672 : 268))

  useLayoutEffect(() => {
    const s = createWheel(cv.current, {
      onTurn: (P) => { const k = Math.floor(P * 52); if (k !== sent.current) { sent.current = k; setPos(P) } },
      onPlace: ({ orb, rows, late, G, rowY, notch, month: mo, veil }) => {
        const d = dom.current; if (!d) return
        const put = (el, x, y) => { el.style.transform = `translate(${x}px, ${y}px)` }
        put(d.querySelector(".me-orb"), orb.x - 20, orb.y - 20); put(d.querySelector(".me-hub"), G.cx, G.cy); d.style.setProperty("--hub", `${G.r0 * 1.7}px`)
        d.querySelectorAll(".me-month").forEach((el, i) => { const [x, y] = mo(i), under = x < shy.current.r && y < shy.current.b; put(el, x, y); el.style.opacity = under ? 0 : veil(i); el.style.visibility = under ? "hidden" : "" }); d.querySelectorAll(".me-notch").forEach((el) => put(el, ...notch(Number(el.dataset.t), Number(el.dataset.ring)))); d.querySelector(".me-top").style.transform = G.phone ? "" : `translateY(${rowY(G, 0) - 50}px)`
        if (!G.phone) d.querySelectorAll(".me-row").forEach((el) => { const r = rows.get(el.dataset.code); if (r) { el.style.transform = `translateY(${rowY(G, r.y.x)}px)`; el.style.opacity = r.a.x * late } })
      },
    })
    wheel.current = s; born.current = false; sent.current = Math.floor(pos * 52)
    const el = ref.current, spin = (e) => { if (!s.over(...xy(e))) return; e.preventDefault(); turnTo(s.pos() + clamp((e.deltaY || e.deltaX) / 2600, -0.06, 0.06), false) }
    el.addEventListener("wheel", spin, { passive: false })
    return () => { el.removeEventListener("wheel", spin); s.stop(); hideTip() }
  }, []) // eslint-disable-line
  const xy = (e) => { const b = ref.current.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top] }
  const cut = year < HERE.year ? 1 : year > HERE.year ? 0 : HERE.at
  useLayoutEffect(() => { wheel.current.set({ c: paletteOf(cv.current, theme), dark: theme === "dark", years: YEARS.length, ...(born.current ? null : { goal: pos }), max, count: top.length, right: open ? 420 : 0, listX, cut, ahead, here: HERE.at, now: year === HERE.year, focus, hot, notches: marks, ghosts: stack ? totals : [], rings: list.map((r) => ({ short: shortFamily(r.family), mean: r.mean, v: shape(r, year) })) }); born.current = true }, [theme, max, top.length, listX, cut, ahead, year, focus, hot, marks, stack, totals, list]) // eslint-disable-line
  useLayoutEffect(() => { wheel.current.set({ rows: top }) }, [top])
  // Ay adları kahraman rakamın altına girmez
  useLayoutEffect(() => { const b = ref.current.getBoundingClientRect(), a = [...ref.current.querySelectorAll(".ty-hero *")].map((el) => el.getBoundingClientRect()).filter((r) => r.width && r.width < b.width * 0.6); shy.current = { r: Math.max(0, ...a.map((r) => r.right - b.left)) + 24, b: Math.max(0, ...a.map((r) => r.bottom - b.top)) + 12 } }, [sel.code, family, unit, W, year, slot])
  useLayoutEffect(() => { if (W && H) wheel.current.size(W, slim ? zone : H, R) }, [W, H, slim, zone, R])
  useEffect(() => lightTarget("cark", () => { const b = ref.current?.getBoundingClientRect(), G = wheel.current?.geo(); return b?.width ? { left: b.left + G.cx - G.R - 22, top: b.top + G.cy - G.R - 22, width: G.R * 2 + 44, height: G.R * 2 + 44 } : null }), []) // eslint-disable-line
  useEffect(() => lightTarget("one-cikan", () => { const a = [...(dom.current?.querySelectorAll(".me-top, .me-row") ?? [])].map((el) => el.getBoundingClientRect()).filter((r) => r.width); if (!a.length) return null; const l = Math.min(...a.map((r) => r.left)), t = Math.min(...a.map((r) => r.top)); return { left: l - 8, top: t - 6, width: Math.max(...a.map((r) => r.right)) - l + 16, height: Math.max(...a.map((r) => r.bottom)) - t + 12 } }), [])

  /** Haftaya dön; adres durunca yazılır */
  const turnTo = (P, settle = true) => { const k = clamp(P, 0.002, YEARS.length - 0.002), to = settle ? (Math.floor(k * 52) + 0.5) / 52 : k; wheel.current.turn(to); return to }
  useEffect(() => { const id = setTimeout(() => { if (wheel.current.held() || Math.abs(wheel.current.goal() - pos) > 0.02) return; const to = (Math.floor(pos * 52) + 0.5) / 52; wheel.current.turn(to); const home = year === HERE.year && slot === HERE.slot; if (String(slot) !== query.hafta || String(year) !== query.yil) go("mevsim", { ...query, hafta: home ? undefined : slot, yil: home ? undefined : year }, { replace: true }) }, 320); return () => clearTimeout(id) }, [pos]) // eslint-disable-line
  useEffect(() => { const to = first(); if (Math.floor(to * 52) !== Math.floor(pos * 52)) turnTo(to) }, [query.hafta, query.yil]) // eslint-disable-line
  const homeAt = YEARS.findIndex((q) => q.year === HERE.year) + (HERE.slot + 0.5) / 52, today = () => { play(false); turnTo(homeAt) }
  const setYear = (i) => { const P = i + (pos - yi); wheel.current.set({ goal: P, pos: P }); sent.current = Math.floor(P * 52); setPos(P) }
  useEffect(() => { if (!playing) return undefined; const end = YEARS.findIndex((q) => q.year === HERE.year), id = setTimeout(() => (yi >= end ? play(false) : setYear(yi + 1)), 1150); return () => clearTimeout(id) }, [playing, yi]) // eslint-disable-line
  const start = () => { if (playing) { play(false); return } setStack(true); setYear(0); play(true) }

  const over = (e) => { if (press.current) { if (press.current.grab) { const n = wheel.current.drag(...xy(e)); if (n > 0.004 && !press.current.moved) { press.current.moved = true; hideTip(); setHover(null) } } return } if (e.pointerType === "touch") return; const h = e.target === cv.current ? wheel.current.hit(...xy(e)) : null; setHover(h ? h.k : null); if (!h) { hideTip(); return } const q = weekOf(w, { family: names[h.k], region }, unit, year, h.slot); if (q) showTip(e.clientX, e.clientY - 4, tipBox(names[h.k], [[`${day(ALL[q.i])} haftası`, f(q.v), q.i < N ? "var(--ty-ink)" : "var(--ty-light)"], ["Ortalamaya göre", signed(q.lift, 0)], ["Zirvesi", day(ALL[slotWeek(year, peakOf(list[h.k], year))] ?? ALL[q.i])]])) }
  const down = (e) => { if (e.button || e.target !== cv.current) return; const p = xy(e); press.current = { grab: wheel.current.over(...p), p }; if (press.current.grab) { play(false); wheel.current.grab(...p); e.currentTarget.setPointerCapture(e.pointerId) } }
  const up = (e) => { const d = press.current; press.current = null; if (!d?.grab) return; const P = wheel.current.release(); turnTo(d.moved ? P : pos); if (!d.moved) { const h = wheel.current.hit(...xy(e)); if (h) setSel({ family: family === names[h.k] && !code ? undefined : names[h.k], code: undefined }) } }
  const keys = { arrowright: () => turnTo(wheelGoal() + 1 / 52), arrowleft: () => turnTo(wheelGoal() - 1 / 52), pageup: () => turnTo(wheelGoal() - 4 / 52), pagedown: () => turnTo(wheelGoal() + 4 / 52), home: today, escape: () => { if (query.mercek) return false; if (playing) play(false); else if (code) setSel({ code: undefined }); else if (family) setSel({ family: undefined }); else if (stack) setStack(false); else if (Math.abs(pos - homeAt) > 0.01) today(); else return false; return undefined } }, wheelGoal = () => (Math.floor(wheel.current.goal() * 52) + 0.5) / 52
  useKeys(Object.fromEntries(Object.entries(keys).map(([k, fn]) => [k, (e) => (k !== "escape" && e.target.closest?.(".ty-seg, .ty-lens, .ty-pop, .ty-ask, input") ? false : fn(e))])))
  const from = ALL[slotWeek(year, slot)]

  return (
    <>
      <Scope sel={sel} onSel={setSel} phone={phone} />
      <Stage className="me-stage" data-lens={open || undefined} height={slim ? `max(calc(100dvh - ${phone ? 3.375 : 4.375}rem), calc(${zone + (phone ? 312 : 256)}px + env(safe-area-inset-bottom)))` : "max(35rem, calc(100dvh - 4.375rem))"} ref={ref} onPointerMove={over} onPointerDown={down} onPointerUp={up} onPointerCancel={() => { press.current = null; wheel.current.release() }} onPointerLeave={() => { setHover(null); hideTip() }}>
        <canvas ref={cv} style={slim ? { height: zone } : undefined} tabIndex={0} role="slider" aria-label="Mevsim çarkı" aria-valuemin={1} aria-valuemax={52} aria-valuenow={slot + 1} aria-valuetext={from ? `${day(from)} ${year} haftası, ${now ? f(now.v) : ""}` : `${year}`} />
        <div ref={dom} className="me-dom" data-ahead={ahead || undefined}>
          {Array.from({ length: 12 }, (_, i) => <span key={i} className="me-month" data-on={from?.getMonth() === i || undefined}><button type="button" onClick={() => turnTo(yi + (i + 0.35) / 12)}>{month(new Date(2026, i, 1))}</button></span>)}
          {marks.filter((q) => q.on && q.key !== "bayram").map((q) => <span key={q.id} className="me-notch" data-t={(q.a + q.b) / 2} data-ring={q.ring}><button type="button" aria-label={q.label} data-tip={`${q.label}, ${day(q.from)}`} onClick={() => turnTo(yi + (q.a + q.b) / 2)}><Icon of={iconOf({ stone: q })} size={12} weight={1.9} /></button></span>)}
          <div className="me-hub" aria-hidden="true"><span>{from ? <><b>{from.getDate()}</b><em>{month(from, true)}</em></> : <b>–</b>}<small>{year}</small></span></div>
          <button type="button" className="me-orb" data-off={year !== HERE.year || undefined} aria-label="Bugün" data-tip="Bugün" onClick={today} />
          <div className="me-list" style={slim ? undefined : { left: listX }}>
            <span className="me-top" id="me-top" data-tip="Kendi ortalamasına göre en güçlü ürünler">{top.length > 0 && "Öne çıkanlar"}</span>
            <div role="list" aria-labelledby="me-top">{top.map((p) => <button key={p.code} type="button" role="listitem" className="me-row" data-code={p.code} data-on={code === p.code || undefined} data-tip={against(p.lift).replace(/^./, "O")} style={{ "--s": p.share }} onPointerEnter={() => setHot(p.code)} onPointerLeave={() => setHot(null)} onFocus={() => setHot(p.code)} onBlur={() => setHot(null)} onClick={() => openProduct(p.code, region)}><span>{p.name}</span><i>{f(p.v)}{p.ago > 0 && <Delta v={p.v / p.ago - 1} digits={0} />}</i></button>)}</div>
            {!top.length && <Empty>Tahminin ötesi</Empty>}
          </div>
        </div>
        <Hero sub={now && <>{now.ago > 0 && <><Delta v={now.v / now.ago - 1} /><span className="ty-tab" data-tip={`${year - 1}, aynı hafta`}>{year === HERE.year ? "geçen yıl" : "bir yıl önce"} {f(now.ago)}</span></>}</>}>{now && <span className="me-who" data-tip={`Yılın ${against(now.lift)}`}>{day(from)} haftası{family ? `, ${item?.name ?? shortFamily(family)}` : ""}</span>}<Num className="ty-big" v={now?.v} {...numOf(unit, now?.v)} still /></Hero>
        <Dock>
          <Button kind="ghost" icon={playing ? PauseIcon : PlayIcon} lit={playing} tip={playing ? "Durdur" : "Yılları oynat"} onClick={start} />
          <Segmented label="Yıl" value={String(year)} onChange={(y) => { play(false); setYear(YEARS.findIndex((q) => q.year === Number(y))) }} options={YEARS.map((q) => ({ id: String(q.year), label: phone ? `’${String(q.year).slice(2)}` : String(q.year) }))} />
          <hr />
          <Button kind="ghost" icon={Layers01Icon} lit={stack} aria-pressed={stack} data-light="yillar" tip="Yılları üst üste" aria-label="Yılları üst üste" onClick={() => setStack((v) => !v)} />
          <hr />
          <Segmented label="Birim" value={unit} onChange={(u) => view.set({ unit: u })} options={[{ id: "lira", label: "₺" }, { id: "ton", label: "ton" }]} />
        </Dock>
      </Stage>
    </>
  )
}
const peakOf = (r, year) => { const v = r.byYear[year].map((x) => x ?? 0); return v.indexOf(Math.max(...v)) }
