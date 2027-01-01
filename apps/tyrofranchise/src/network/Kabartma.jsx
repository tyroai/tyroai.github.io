// Kabartma: üç boyutlu levha ve zaman şeridi. Küreyi geriye çekince ağ o güne döner; oynatınca 24 ay yeniden kurulur.
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import PauseIcon from "@hugeicons/core-free-icons/PauseIcon"
import PlayIcon from "@hugeicons/core-free-icons/PlayIcon"
import { Button, clamp, hideTip, isCalm, monthYear, num, Stage, useLight, usePhone } from "@tyro/ui"
import { CITIES } from "@tyro/world"
import { candidatesFor, dealers, hollows, metric as metricOf, monthDate, networkAt, NOW, openDealer, province, series, setQuery, shapeOf, totalsAt, useSel, view } from "@/state/index.js"
import { createClock, useMonth, usePlaying } from "./clock.js"
import { glance } from "./glance.js"
import { dayAt, FIRST, lamps, monthAt, pits, shapeAt, sparks } from "./model.js"
import { X, Y } from "./pins.js"
import { tipOf } from "./read.js"
import { Relief } from "./Relief.jsx"
import { Timeline } from "./Timeline.jsx"
import "./network.css"

const regionOf = new Map(CITIES.map((c) => [c.plate, c.region]))
const boxOf = (plates) => plates.map((p) => shapeOf.get(p).box).reduce((a, b) => [Math.min(a[0], X(b[0])), Math.min(a[1], Y(b[1])), Math.max(a[2], X(b[2])), Math.max(a[3], Y(b[3]))], [99, 99, -99, -99])
const askedMonth = (q) => (/^\d+$/.test(q ?? "") ? clamp(+q, 0, NOW) : NOW)
const firstTime = () => { try { const k = "tyrofranchise.acilis", seen = sessionStorage.getItem(k); sessionStorage.setItem(k, "1"); return !seen } catch { return false } }

export function Kabartma({ metric, region, plate, query }) {
  const as = view.use((v) => v.dealer), phone = usePhone(), { on: lit } = useLight(), look = glance.use((g) => g), relief = useRef(null), asked = askedMonth(query.m)
  const [clock] = useState(() => { const c = createClock(dayAt(asked)); if (asked === NOW && !isCalm() && firstTime()) { c.t = FIRST; c.to(0, 1350) } return c })
  const m = useMonth(clock), playing = usePlaying(clock), all = useSel(dealers), own = as ? all[0] : null, line = useSel(series, metric, region), empty = useSel(hollows), waiting = useSel(candidatesFor, plate ?? 0), now = useSel(totalsAt, m, metric, region)
  const a = useSel(lamps), b = useSel(pits), c = useSel(sparks), d = useSel(shapeAt, metric), rev = useMemo(() => ({}), [a, b, c, d]) // eslint-disable-line
  const heard = useRef(asked), settle = useCallback((month) => { heard.current = month; setQuery({ m: month === NOW ? null : month }) }, [])
  useEffect(() => { if (heard.current === asked) return; heard.current = asked; if (Math.round(monthAt(clock.aim)) !== asked && !clock.playing) clock.to(dayAt(asked), 800) }, [asked, clock])
  useEffect(() => { clock.onEnd = () => settle(NOW); return () => { clock.onEnd = null } }, [clock, settle])
  const toggle = useCallback(() => { hideTip(); if (playing) { clock.stop(); settle(Math.round(monthAt(clock.t))) } else { setQuery({ il: null }); clock.play() } }, [playing, clock, settle])
  useEffect(() => { if (query.oynat) { setQuery({ oynat: null, m: null, il: null }); clock.play() } }, [query.oynat, clock])
  useEffect(() => { if (!lit && (look.dealer || look.plate)) glance.set({ dealer: null, plate: null }) }, [lit]) // eslint-disable-line
  const see = useMemo(() => ({ metric, region, plate, dealer: null, as: own?.plate ?? null, regionOf }), [metric, region, plate, own?.plate])
  const focus = useMemo(() => {
    const near = (id, r) => { const l = a.find((x) => x.id === id); return l && [l.tx - r, l.ty - r * 0.6, l.tx + r, l.ty + r * 0.6] }
    if (look.dealer && near(look.dealer, 1)) return { box: near(look.dealer, 1.3), max: 3 }
    if (look.plate) return { box: boxOf([look.plate]), max: 2.6 }
    if (plate) return { box: boxOf([plate]), max: 4 }
    if (own) return { box: near(own.id, 0.75), max: 4.2 }
    if (region) return { box: boxOf(CITIES.filter((x) => x.region === region).map((x) => x.plate)), max: 2.6 }
    return null
  }, [look, plate, own?.id, region, a]) // eslint-disable-line
  const tags = useMemo(() => {
    const at = new Map(networkAt(NOW, metric).map((r) => [r.id, r.value])), big = [...all].sort((p, q) => (at.get(q.id) ?? 0) - (at.get(p.id) ?? 0)), name = (x) => ({ key: x.id, at: `bayi:${x.id}`, text: x.name, note: at.get(x.id) == null ? "yeni" : metricOf(metric).format(at.get(x.id)), kind: "ad" })
    if (playing || own || m !== NOW) return []
    if (plate) return [...waiting.filter((x) => x.stage > 1).map((x) => ({ key: x.id, at: "yer", xy: [x.lon, x.lat], text: x.name, kind: "aday" })), ...big.filter((x) => x.plate === plate).map(name)]
    if (region) return big.filter((x) => x.region === region).slice(0, phone ? 5 : 8).map(name)
    return look.dealer ? [] : empty.slice(0, 3).map((x) => ({ key: `il-${x.plate}`, at: "yer", xy: [x.lon, x.lat], text: x.name, kind: "oyuk" }))
  }, [metric, playing, plate, own, region, look.dealer, m, all, empty, waiting, phone])
  const births = useMemo(() => { const live = new Map(all.map((x) => [x.id, x.live])); return a.filter((l) => l.opened > FIRST && (!region || l.region === region)).map((l) => ({ ...l, tall: 9 + Math.min(14, (live.get(l.id) ?? 0) / 3) })) }, [a, all, region])
  const pad = useMemo(() => (phone ? { top: 24, bottom: 130 } : { top: 20, bottom: 126 }), [phone])
  const pick = useCallback((hit) => { if (hit.id) openDealer(hit.id); else if (hit.plate && !as) setQuery({ il: hit.plate === plate ? null : hit.plate }); else if (plate) setQuery({ il: null }) }, [as, plate])
  const tip = useCallback((hit) => tipOf(hit, m, metric, province, (p) => candidatesFor(p).length), [m, metric])
  return (
    <Stage className="ag-stage ag-kart" data-near={focus ? "" : undefined}>
      <Relief ref={relief} clock={clock} see={see} focus={focus} pad={pad} tags={tags} onPick={pick} tipOf={tip} rev={rev} label="Bayi ağı kabartması. Oklarla bayiler arasında gezin, Enter ile açın." />
      <div className="ag-an"><Button kind="soft" size="sm" icon={playing ? PauseIcon : PlayIcon} onClick={toggle}>{playing ? "Durdur" : "24 ayı oynat"}</Button><span>{m === NOW ? "Bugün" : monthYear(monthDate(m))}<b>{num(now.live)} abonelik</b></span></div>
      <Timeline clock={clock} data={line} births={births} format={metricOf(metric).format} onSettle={settle} onToggle={toggle} />
    </Stage>
  )
}
