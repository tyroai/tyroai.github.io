// Altı slayt: her birinde tek soru, tek okunur çizim. Her şey tıklanır ve ayrıntısına gider. Küre slayttan slayta, o an bakılması gereken yere yürür (data-kure).
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import { Face, area, curve, linear, money, month, num, pct, sum, useReveal, useSize, useTheme } from "@tyro/ui"
import { MEMBER, MONTHS, NOW, PROJECT, TEAM, TODAY_D, openPerson, openProject, openStone, when, yarn } from "../state/index.js"
import { Key, StoneTag, Swatch, days } from "@/look/parts.jsx"
import { Day } from "./Overview.jsx"
import { fanLayout, paintFan, palette, prepare } from "./Deck.paint.js"
import { Decisions, useDecisions } from "./Deck.decide.jsx"

/** Tuval + açılış. still: yazdırma, doğrudan son hâli */
function Paint({ draw, D, still, w, h }) {
  const cv = useRef(null), [theme] = useTheme(), q = useReveal(1500, w > 0 ? 1 : 0), P = useRef({})
  useLayoutEffect(() => {
    if (!w || !h) return
    if (P.current.theme !== theme) P.current = { theme, v: palette(cv.current.parentElement) }
    draw(prepare(cv.current, w, h, still ? 2 : undefined), w, h, P.current.v, still ? 1 : q, D)
  }, [draw, D, still, w, h, theme, still ? 1 : q]) // eslint-disable-line
  return <canvas ref={cv} aria-hidden="true" />
}
const monthName = (m) => (m.date.getMonth() === 0 ? m.date.getFullYear() : month(m.date))
/** En çok ertelenen kilometre taşı: dördüncü slaytın konusu. Ertelenen yoksa null */
const slipped = (D) => { const t = D.stones().filter((x) => !x.done).sort((a, b) => b.slips - a.slips || b.slipDays - a.slipDays)[0]; return t?.slips ? t : null }
/** Küre buraya gelir; yer kapla, boyun s olsun */
const Spot = ({ s, style }) => <i data-kure={s} style={style} />

// ── 1. Durum ──
function State1({ D, w, h, still }) {
  const L = fanLayout(w, h, D)
  return <><Paint draw={paintFan} {...{ D, w, h, still }} /><Spot s={w < 620 ? 44 : 92} style={{ left: L.orb.x, top: L.orb.y }} />
    {MONTHS.map((m) => { const x = L.x(m.w * 7), skip = (L.x(7) - L.x(0)) * 4.3 < 32 && m.date.getMonth() % 2; return !skip && x > 20 && x < w - 14 ? <span key={m.w} className="pz-month" data-year={m.date.getMonth() === 0 || undefined} style={{ left: x, top: h - (L.tight ? 150 : 112) }}>{monthName(m)}</span> : null })}
    {L.list.map((p, i) => <button key={p.id} type="button" className="pz-end" data-tight={L.tight || undefined} style={{ left: L.tight ? undefined : Math.max(L.x(p.finish.all.at(-1)), L.x(p.end)) + 14, right: L.tight ? 12 : undefined, top: L.y(i) }} data-tip={`Planlanan ${when(p.end)}, olası ${when(p.finish.p50)} – ${when(p.finish.p80)}`} onClick={() => openProject(p.id)}><b>{p.name}</b>{p.finish.late > 0.3 && <em data-tone={p.finish.late > 0.5 ? "bad" : "warn"}>{pct(p.finish.late)}</em>}</button>)}</>
}

// ── 2. Ekip: her yüz bir kişi, durduğu sütun 12 haftalık doluluğu ──
function Team({ D, w }) {
  const phone = w < 620, [box, { w: W, h: H }] = useSize(), n = phone ? 5 : 10, step = 1 / n, team = D.totals(), people = useMemo(() => TEAM.map((t) => D.person(t.id)), [D])
  const cols = Array.from({ length: n }, (_, i) => people.filter((p) => Math.min(n - 1, Math.floor(p.occupancy / step)) === i).sort((a, b) => b.occupancy - a.occupancy)), most = Math.max(...cols.map((c) => c.length))
  const wide = (W / n) > 96, across = wide ? 1 : Math.max(1, Math.floor((W / n - 6) / 30)), size = Math.max(22, Math.min(wide ? 44 : 30, (H - 8) / Math.ceil(most / across) - 6)), zone = [[0, 0.5, "Yeri var"], [0.5, 0.8, "Dengeli"], [0.8, 1, "Dolu"]]
  return <div className="pz-govde pz-ekip">
    <div className="pz-bolge">{zone.map(([a, b, name]) => <span key={name} style={{ flexGrow: b - a }}><b>{num(people.filter((p) => p.occupancy >= a && (p.occupancy < b || b === 1)).length)}</b> {name.toLocaleLowerCase("tr")}</span>)}</div>
    <div ref={box} className="pz-yuzler" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))`, "--s": `${size}px` }}>{H > 0 && cols.map((c, i) => <div key={i} data-genis={wide || undefined} style={{ gridTemplateColumns: `repeat(${across}, max-content)` }}>{c.map((p) => <button key={p.id} type="button" data-sik={p.bulges.length > 0 || undefined} onClick={() => openPerson(p.id)} data-tip={`${p.name}, ${p.role}: 12 haftada ${pct(p.occupancy)} dolu${p.bulges.length ? `, ${when(p.bulges[0].peakW * 7)} haftası ${pct(p.bulges[0].peak)}` : ""}`}><Face name={p.name} photo={p.photo} size={Math.round(size)} tip={false} />{wide && <b>{p.first}</b>}</button>)}</div>)}</div>
    <div className="pz-eksen"><Spot s={phone ? 26 : 38} style={{ left: `${team.occupancy * 100}%`, top: 0 }} />{Array.from({ length: phone ? 6 : 11 }, (_, i) => i / (phone ? 5 : 10)).map((v) => <span key={v} style={{ left: `${v * 100}%` }}>{pct(v)}</span>)}</div>
    <Key items={[["Küre, ekibin ortalaması", "nokta", "var(--ty-ink)"], ["En az bir haftası %100'ü aşıyor", "nokta", "var(--ty-bad)"]]} />
  </div>
}

// ── 3. Sıkışanlar: hafta hafta doluluk, %100 çizgisini aşan kısım kırmızı ──
function Squeezed({ D, w, still }) {
  const phone = w < 620, N = phone ? 9 : 13, { all, undo } = useDecisions(), near = D.bulges().filter((b) => b.w0 < N), calm = near.length === 0, ids = calm ? [...D.people()].sort((a, b) => b.occupancy - a.occupancy).slice(0, 3).map((p) => p.id) : [...new Set(near.map((b) => b.p))].map((id) => [id, Math.max(...near.filter((z) => z.p === id).map((z) => z.peak))]).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([id]) => id), top = 2, weeks = Array.from({ length: N }, (_, i) => i)
  return <div className="pz-govde pz-sikisan" style={{ "--n": N, "--satir": ids.length }}>
    <div className="pz-aylar"><Spot s={phone ? 30 : 44} style={{ left: 0, top: "50%" }} /><div>{MONTHS.filter((m) => m.w >= 1.6 && m.w < N - 0.5).map((m) => <span key={m.w} style={{ left: `${(m.w / N) * 100}%` }}>{monthName(m)}</span>)}<span style={{ left: 0 }}>Bu hafta</span></div></div>
    {ids.map((id) => { const m = MEMBER.get(id), cells = weeks.map((x) => D.cell(id, x)), peak = weeks.reduce((a, x) => (cells[x].v > cells[a].v ? x : a), 0), fix = all.find((x) => x.p === id && x.kind === "sikisan"); return <button key={id} type="button" className="pz-kisi" onClick={() => openPerson(id)}>
      <span className="pz-kim"><Face name={m.name} photo={m.photo} size={phone ? 36 : 52} tip={false} /><span><b>{m.first}</b><small>{m.role}</small></span></span>
      <span className="pz-cubuklar">{weeks.map((x) => { const c = cells[x], v = Math.min(top, c.v); return <i key={x} style={{ "--v": Math.min(1, v) / top, "--t": Math.max(0, v - 1) / top }} data-tip={`${when(x * 7)} haftası ${pct(c.v)}${c.segs.length ? `: ${[...new Set(c.segs.map((s) => PROJECT.get(s.pr).name))].join(", ")}` : ""}`}>{x === peak && c.v > 1.02 && <b>{pct(c.v)}</b>}<u /><s /></i> })}</span>
      <span className="pz-cozum">{fix ? undo[fix.id] ? <><small>Çözüldü</small><b>{fix.fix.done}</b></> : <><small>Çözümü hazır</small><b>{fix.fix.label}</b></> : <><small>En yoğun hafta</small><b>{when(peak * 7)}</b></>}</span>
    </button> })}
  </div>
}

// ── 4. Kilometre taşları: ertelenen taş plandan plana atlar, altında sıradakiler ──
function Milestones({ D, w }) {
  const phone = w < 620, t = slipped(D), next = D.stones().filter((x) => !x.done && x.d >= TODAY_D).sort((a, b) => a.d - b.d).slice(0, phone ? 2 : 5), [box, { w: W, h: H }] = useSize()
  const hops = t ? t.trail.slice(-4) : [], guess = t && t.p80 > t.d + 2, a = hops[0]?.d ?? 0, z = Math.max(t ? (guess ? t.p80 : t.d) : 0, TODAY_D), pad = Math.max(8, (z - a) * 0.1), x = linear([a - pad, z + pad * 1.5], [0, W]), base = H - (phone ? 52 : 62), lift = Math.max(24, Math.min(base - 46, phone ? 100 : 190))
  return <div className="pz-govde pz-taslar">
    {t && <button type="button" ref={box} className="pz-atla" onClick={() => openStone(t.id)} aria-label={`${t.name}: ${hops.map((q) => when(q.d)).join(", ")}`}>{W > 0 && <>
      <svg width={W} height={H} aria-hidden="true"><line x1="0" x2={W} y1={base} y2={base} className="yol" />
        {hops.slice(1).map((q, i) => { const p = x(hops[i].d), r = x(q.d), top = base - lift * (0.62 + 0.38 * Math.min(1, (r - p) / (W * 0.4))); return <path key={i} className="zipla" d={`M${p} ${base - 12}C${p + (r - p) * 0.22} ${top - lift * 0.16} ${r - (r - p) * 0.22} ${top - lift * 0.16} ${r} ${base - 14}`} /> })}
        {guess && <path className="olasi" d={`M${x(t.d)} ${base}H${x(t.p80)}`} />}
        {hops.map((q, i) => <circle key={i} cx={x(q.d)} cy={base} r={i === hops.length - 1 ? 9 : 6.5} className={i === hops.length - 1 ? "son" : "eski"} />)}
        {guess && <circle cx={x(t.p80)} cy={base} r="6.5" className="belki" />}</svg>
      {hops.slice(1).map((q, i) => { const p = x(hops[i].d), r = x(q.d); return <span key={i} className="pz-neden" style={{ left: (p + r) / 2, top: base - lift * 0.5, maxWidth: Math.max(84, (r - p) * 0.8) }}><b>{days(q.d - hops[i].d)}</b>{!phone && <small>{q.why ?? "Tarih değişti"}</small>}</span> })}
      {hops.map((q, i) => <span key={i} className="pz-plan" data-son={i === hops.length - 1 || undefined} style={{ left: x(q.d), top: base + 16 }}><b>{when(q.d)}</b><small>{i === hops.length - 1 ? "Bugünkü plan" : i ? `${i + 1}. plan` : "İlk plan"}</small></span>)}
      {guess && x(t.p80) - x(t.d) > 84 && <span className="pz-plan" data-belki="" style={{ left: x(t.p80), top: base + 16 }}><b>{when(t.p80)}</b><small>Olası</small></span>}
      <Spot s={phone ? 24 : 34} style={{ left: x(TODAY_D), top: base }} /></>}</button>}
    <section className="pz-sirada"><h3>Sıradaki kilometre taşları</h3><ul>{next.map((q) => <li key={q.id}><button type="button" onClick={() => openStone(q.id)}><Day d={q.d} /><span className="pj-iki"><b>{q.name}</b><small>{PROJECT.get(q.pr).name}</small></span><span className="pz-alt"><Swatch id={q.pr} size={30} /><StoneTag t={q} /></span></button></li>)}</ul></section>
  </div>
}

// ── 5. Bütçe: harcanan dolu, beklenen açık, üstünde tavan ──
const CASH = [-26, 39]
function Budget({ D, w, still }) {
  const phone = w < 620, [box, { w: W, h: H }] = useSize(), q = useReveal(1100, W > 0 ? 1 : 0), p = still ? 1 : q, t = D.totals(), live = D.live(), over = live.filter((x) => x.budget.bust).sort((a, b) => b.budget.over - a.budget.over).slice(0, phone ? 2 : 3)
  const at = (b, wk) => { const ws = b.weeks, r = ws[Math.min(ws.length - 1, wk - ws[0].w)]; return !r || wk < ws[0].w ? 0 : r.ahead ?? r.spent }, rows = useMemo(() => Array.from({ length: CASH[1] - CASH[0] + 1 }, (_, i) => [CASH[0] + i, sum(D.projects(), (x) => at(x.budget, CASH[0] + i))]), [D]) // eslint-disable-line
  const x = linear(CASH, [0, W]), y = linear([0, Math.max(t.cap, t.eac) * 1.06], [H - 26, 30]), past = [...rows.filter(([k]) => k < NOW), [NOW, t.spent]].map(([k, v]) => [x(k), y(v)]), ahead = [[NOW, t.spent], ...rows.filter(([k]) => k > NOW)].map(([k, v]) => [x(k), y(v)]), foot = (a) => a.map(([k]) => [k, H - 26]), bad = t.eac > t.cap
  return <div className="pz-govde pz-butce">
    <div ref={box} className="pz-egri">{W > 0 && <><svg width={W} height={H} role="img" aria-label={`Harcanan ${money(t.spent)}, beklenen ${money(t.eac)}, tavan ${money(t.cap)}`}>
      <defs><clipPath id={still ? "pzk" : "pzc"}><rect x="0" y="0" width={W * p} height={H} /></clipPath></defs>
      {MONTHS.filter((m) => m.w > CASH[0] + 1 && m.w < CASH[1] - 1).map((m, i) => (!phone || i % 2 === 0) && <g key={m.w}><line x1={x(m.w)} x2={x(m.w)} y1="30" y2={H - 26} className="izgara" /><text x={x(m.w) + 5} y={H - 6}>{monthName(m)}</text></g>)}
      <g clipPath={`url(#${still ? "pzk" : "pzc"})`}><path d={area(ahead, foot(ahead))} className="beklenen" /><path d={curve(ahead)} className="beklenen-c" /><path d={area(past, foot(past))} className="harcanan" /><path d={curve(past)} className="harcanan-c" /></g>
      <line x1="0" x2={W} y1={y(t.cap)} y2={y(t.cap)} className="tavan" /></svg>
      <span className="pz-para" style={{ left: 0, top: y(t.cap), translate: "0 -112%" }}>Tavan <b>{money(t.cap)}</b></span>
      <span className="pz-para" data-son="" data-t={bad ? "kotu" : undefined} style={{ right: 0, top: y(t.eac), translate: bad ? "0 -112%" : phone ? "0 1.5rem" : "0 1.25rem" }}>Yıl sonu beklenen <b>{money(t.eac)}</b></span>
      <span className="pz-para" style={{ left: x(NOW), top: y(t.spent), translate: phone ? "calc(-100% - 1.25rem) -85%" : "calc(-100% - 2rem) -80%" }}>Bugüne kadar <b>{money(t.spent)}</b></span>
      <Spot s={phone ? 30 : 42} style={{ left: x(NOW), top: y(t.spent) }} /></>}</div>
    <section className="pz-asan"><h3>{over.length ? "Tavanını aşacak" : "Tavanını aşan proje yok"}</h3><ul>{(over.length ? over : [...live].sort((a, b) => b.budget.ratio - a.budget.ratio).slice(0, 3)).map((o) => <li key={o.id}><button type="button" onClick={() => openProject(o.id, "butce")}><Swatch id={o.id} size={44} /><span className="pj-iki"><b>{o.name}</b><small>Tavanı {money(o.budget.cap)}</small></span><em data-t={o.budget.bust ? "kotu" : undefined}>{o.budget.bust ? `+${money(o.budget.over)}` : pct(o.budget.ratio)}</em></button></li>)}</ul></section>
  </div>
}

export const SCENES = [
  { id: "durum", name: "Durum", Draw: State1, line: (D) => { const t = D.totals(); return t.late ? [`${t.active + t.waiting} projeden`, `${t.late} tanesi`, "gecikebilir"] : [`${t.active + t.waiting} proje`, "", "zamanında ilerliyor"] } },
  { id: "ekip", name: "Ekip", Draw: Team, line: (D) => { const t = D.totals(); return [`${t.people} kişilik ekip önümüzdeki 12 haftada`, pct(t.occupancy), "dolu"] } },
  { id: "sikisanlar", name: "Sıkışanlar", Draw: Squeezed, line: (D) => { const b = [...D.bulges()].sort((a, z) => z.peak - a.peak)[0]; return b ? [`${D.totals().squeezed} kişinin işi haftasına sığmıyor, en çok ${MEMBER.get(b.p).first}:`, pct(b.peak), ""] : ["Herkesin işi haftasına", "sığıyor", ""] } },
  { id: "taslar", name: "Kilometre taşları", Draw: Milestones, line: (D) => { const t = slipped(D); return t ? [`${t.name} ${t.slips} kez ertelendi,`, `${t.slipDays} gün`, "geride"] : ["Hiçbir kilometre taşı", "", "ertelenmedi"] } },
  { id: "butce", name: "Bütçe", Draw: Budget, line: (D) => { const t = D.totals(), d = t.cap - t.eac; return ["Harcama tavanın", money(Math.abs(d)), d >= 0 ? "altında bitiyor" : "üstünde bitiyor"] } },
  { id: "kararlar", name: "Kararlar", Draw: Decisions, line: (D, n) => (n ? ["", `${n} karar`, "bekliyor"] : ["Bekleyen", "", "karar yok"]) },
]
/** Slaytın kabı: ölçer, çizer, cümleyi yazar. onOrb: kürenin yeri (Sunum tek küreyi oraya yürütür) */
export function Scene({ i, D, still, waiting, onOrb, children }) {
  const [ref, { w, h }] = useSize(), s = SCENES[i], [a, b, c] = s.line(D, waiting), [spot, setSpot] = useState(null)
  useEffect(() => {
    const find = () => { const el = ref.current?.querySelector("[data-kure]"); if (!el) return; const r = el.getBoundingClientRect(), o = ref.current.getBoundingClientRect(), v = { x: Math.round(r.left - o.left), y: Math.round(r.top - o.top), s: +el.dataset.kure }; setSpot((q) => (q && q.x === v.x && q.y === v.y && q.s === v.s ? q : v)) }
    find(); const id = setTimeout(find, 80)
    return () => clearTimeout(id)
  }, [w, h, D, i]) // eslint-disable-line
  useLayoutEffect(() => { if (spot) onOrb?.(spot) }, [spot]) // eslint-disable-line
  return (
    <div ref={ref} className="pz-scene" data-scene={s.id}>
      <h2 className="pz-line">{a} {b && <strong>{b}</strong>} {c}</h2>
      {w > 0 && <s.Draw D={D} w={w} h={h} still={still} />}
      {typeof children === "function" ? spot && children(spot) : children}
    </div>
  )
}
