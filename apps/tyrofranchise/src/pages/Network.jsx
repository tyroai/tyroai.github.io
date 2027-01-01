// Ağ: iğneli levhada bayi ağı. Boy abonelik, parlaklık büyüme, çukur alınmamış pazar. Enstrüman src/network/*
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import PauseIcon from "@hugeicons/core-free-icons/PauseIcon"
import PlayIcon from "@hugeicons/core-free-icons/PlayIcon"
import { Button, clamp, Delta, Dock, Hero, hideTip, isCalm, money, monthYear, num, Num, Segmented, Select, Stage, useKeys, useLight, usePhone, Why } from "@tyro/ui"
import { CITIES, REGIONS } from "@tyro/world"
import { candidatesFor, dealers, hollows, METRICS, metric as metricOf, monthDate, networkAt, NOW, openDealer, province, series, setQuery, shapeOf, useSel, view } from "@/state/index.js"
import { createClock, useMonth, usePlaying } from "@/network/clock.js"
import { glance } from "@/network/glance.js"
import { dayAt, FIRST, lamps, monthAt, pits, shapeAt, sparks } from "@/network/model.js"
import { X, Y } from "@/network/pins.js"
import { ProvinceLens } from "@/network/Province.jsx"
import { heroOf, riskOf, tipOf, whyOf } from "@/network/read.js"
import { Relief } from "@/network/Relief.jsx"
import { Timeline } from "@/network/Timeline.jsx"
import "@/network/network.css"

const regionOf = new Map(CITIES.map((c) => [c.plate, c.region]))
const boxOf = (plates) => plates.map((p) => shapeOf.get(p).box).reduce((a, b) => [Math.min(a[0], X(b[0])), Math.min(a[1], Y(b[1])), Math.max(a[2], X(b[2])), Math.max(a[3], Y(b[3]))], [99, 99, -99, -99])
const askedMonth = (q) => (/^\d+$/.test(q ?? "") ? clamp(+q, 0, NOW) : NOW)
/** Oturumda bir kez: levha 24 ay öncesinden bugüne büyüyerek açılır */
const firstTime = () => { try { const k = "tyrofranchise.acilis", seen = sessionStorage.getItem(k); sessionStorage.setItem(k, "1"); return !seen } catch { return false } }

export function Network({ query, go }) {
  const as = view.use((v) => v.dealer), phone = usePhone(), { on: lit } = useLight(), look = glance.use((g) => g), relief = useRef(null)
  const metric = metricOf(query.olcu).id, region = !as && REGIONS.includes(query.bolge) ? query.bolge : null, plate = !as && shapeOf.has(+query.il) ? +query.il : null, open = query.bayi || null, asked = askedMonth(query.m)
  const [clock] = useState(() => { const c = createClock(dayAt(asked)); if (asked === NOW && !isCalm() && firstTime()) { c.t = FIRST; c.to(0, 1350) } return c })
  const m = useMonth(clock), playing = usePlaying(clock), all = useSel(dealers), own = as ? all[0] : null
  const hero = useSel(heroOf, m, metric, region), why = useSel(whyOf, m, metric, region), risk = useSel(riskOf, region), line = useSel(series, metric, region), empty = useSel(hollows), waiting = useSel(candidatesFor, plate ?? 0)
  const a = useSel(lamps), b = useSel(pits), c = useSel(sparks), d = useSel(shapeAt, metric), rev = useMemo(() => ({}), [a, b, c, d]) // eslint-disable-line

  // Adres ↔ saat: sürükleme bitince yazılır; Sor ya da geri tuşu değiştirince levha oraya akar. Kendi yazdığını dışarıdan gelmiş sanmaz: o arada basılan ok geri sarılmaz
  const heard = useRef(asked)
  const settle = useCallback((month) => { heard.current = month; setQuery({ m: month === NOW ? null : month }) }, [])
  useEffect(() => { if (heard.current === asked) return; heard.current = asked; if (Math.round(monthAt(clock.aim)) !== asked && !clock.playing) clock.to(dayAt(asked), 800) }, [asked, clock])
  useEffect(() => { clock.onEnd = () => settle(NOW); return () => { clock.onEnd = null } }, [clock, settle])
  useEffect(() => { if (query.oynat) { setQuery({ oynat: null, m: null, il: null, bayi: null }); clock.play() } }, [query.oynat, clock])
  const toggle = useCallback(() => { hideTip(); if (playing) { clock.stop(); settle(Math.round(monthAt(clock.t))) } else { setQuery({ il: null, bayi: null }); clock.play() } }, [playing, clock, settle])
  useEffect(() => { if (!lit && (look.dealer || look.plate)) glance.set({ dealer: null, plate: null }) }, [lit]) // eslint-disable-line
  useKeys({
    " ": (e) => (e.target.closest?.("button, [role=slider], a") ? false : toggle()),
    escape: () => { if (plate || open) return false; if (playing) toggle(); else if (region) setQuery({ bolge: null }); else { if (asked !== NOW) setQuery({ m: null }); const s = relief.current?.scene; s?.cam.look({}); s?.wake() } },
  })

  const see = useMemo(() => ({ metric, region, plate, dealer: open, as: own?.plate ?? null, regionOf }), [metric, region, plate, open, own?.plate])
  const focus = useMemo(() => {
    const lens = plate || open ? (phone ? { sy: innerHeight * 0.2 } : { sx: 212 }) : {}, near = (id, r) => { const l = a.find((x) => x.id === id); return l && [l.tx - r, l.ty - r * 0.6, l.tx + r, l.ty + r * 0.6] }
    if (look.dealer && near(look.dealer, 1)) return { box: near(look.dealer, 1.3), max: 3 }
    if (look.plate) return { box: boxOf([look.plate]), max: 2.6 }
    if (open && near(open, 1)) return { box: near(open, 0.9), shift: lens, max: 3.4 }
    if (plate) return { box: boxOf([plate]), shift: lens, max: 4 }
    if (own) return { box: near(own.id, 0.75), max: 4.2 }
    if (region) return { box: boxOf(CITIES.filter((x) => x.region === region).map((x) => x.plate)), max: 2.6 }
    return null
  }, [look, open, plate, own?.id, region, a, phone]) // eslint-disable-line
  const tags = useMemo(() => {
    const now = new Map(networkAt(NOW, metric).map((r) => [r.id, r.value])), big = [...all].sort((p, q) => (now.get(q.id) ?? 0) - (now.get(p.id) ?? 0)), name = (x) => ({ key: x.id, at: `bayi:${x.id}`, text: x.name, note: now.get(x.id) == null ? "yeni" : metricOf(metric).format(now.get(x.id)), kind: "ad" })
    if (playing) return []
    if (plate) return [...waiting.map((x) => ({ key: x.id, at: "yer", xy: [x.lon, x.lat], text: x.name, kind: "aday" })), ...(m === NOW ? big.filter((x) => x.plate === plate).map(name) : [])]
    if (own) return []
    if (region) return m === NOW ? big.filter((x) => x.region === region).slice(0, phone ? 5 : 8).map(name) : []
    return open || look.dealer ? [] : empty.slice(0, phone ? 2 : 3).map((x) => ({ key: `il-${x.plate}`, at: "yer", xy: [x.lon, x.lat], text: x.name, kind: "oyuk" }))
  }, [metric, playing, plate, own, region, open, look.dealer, m, all, empty, waiting, phone])
  const births = useMemo(() => { const live = new Map(all.map((x) => [x.id, x.live])); return a.filter((l) => l.opened > FIRST && (!region || l.region === region)).map((l) => ({ ...l, tall: 9 + Math.min(14, (live.get(l.id) ?? 0) / 3) })) }, [a, all, region])
  const pad = useMemo(() => (phone ? { top: 92, bottom: 262 } : { top: 140, bottom: 196 }), [phone])
  const pick = useCallback((hit) => { if (hit.id) openDealer(hit.id); else if (hit.plate && !as) setQuery({ il: hit.plate, bayi: null }, { replace: !!plate }); else if (plate) setQuery({ il: null }) }, [as, plate])
  const tip = useCallback((hit) => tipOf(hit, m, metric, province, (p) => candidatesFor(p).length), [m, metric])
  return (
    <Stage className="ag-stage" data-near={focus ? "" : undefined} data-lens={(plate || open) && !phone ? "" : undefined}>
      <Relief ref={relief} clock={clock} see={see} focus={focus} pad={pad} tags={tags} onPick={pick} tipOf={tip} rev={rev} label={`Bayi ağı haritası: ${num(hero.dealers)} bayi. Oklarla bayiler arasında gezin, Enter ile açın.`} />
      <Hero sub={<>{m !== NOW ? <b className="ty-2">{monthYear(monthDate(m))}</b> : metricOf(metric).span && <span>{metricOf(metric).span}</span>}{hero.change != null && <span data-tip={m === NOW ? "90 gün öncesine göre" : "Üç ay öncesine göre"}><Delta v={hero.change} good={hero.good} /></span>}{!own && <span>{num(hero.dealers)} bayi</span>}{m === NOW && <button type="button" className="ag-risk" data-tip="30 günde kaçması beklenen yenileme" onClick={() => go("yenileme")}>{money(risk)} riskte</button>}</>}>
        <Why {...why} align="start"><Num v={hero.value} kind={hero.kind} digits={hero.kind === "pct" ? 1 : undefined} unit={metric === "abonelik" ? "abonelik" : undefined} className="ty-big" /></Why>
      </Hero>
      <Timeline clock={clock} data={line} births={births} format={metricOf(metric).format} onSettle={settle} onToggle={toggle} />
      <Dock>
        <Button kind="ghost" icon={playing ? PauseIcon : PlayIcon} className="ag-play" aria-label={playing ? "Durdur" : "24 ayı oynat"} tip={playing ? "Durdur" : "24 ayı oynat"} tipKey="Boşluk" onClick={toggle} />
        <hr />
        <Segmented label="Ölçü" size={phone ? "sm" : undefined} options={METRICS.map((x) => ({ id: x.id, label: x.label, tip: x.tip }))} value={metric} onChange={(v) => setQuery({ olcu: v === "abonelik" ? null : v })} />
        {!as && <><hr /><Select label="Bölge" all="Bütün bölgeler" options={REGIONS} value={region} onChange={(v) => setQuery({ bolge: v, il: null })} /></>}
      </Dock>
      {plate && !open && <ProvinceLens plate={plate} go={go} onClose={() => setQuery({ il: null })} onOpen={() => clock.t < -1 && clock.to(0, 500)} />}
    </Stage>
  )
}
