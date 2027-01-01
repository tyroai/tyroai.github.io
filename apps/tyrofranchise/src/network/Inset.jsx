// Kart boyunda levha: Ağ'daki sahnenin aynısı, bugünün aboneliğiyle. Süzgeç levhayı daraltır ve yaklaştırır, bayi kendi sayfasını, il Ağ'ı açar.
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { go, num } from "@tyro/ui"
import { candidatesFor, dealers, NOW, openDealer, province, provinces, useSel, view } from "@/state/index.js"
import { createClock } from "./clock.js"
import { tipOf } from "./read.js"
import { Relief } from "./Relief.jsx"
import { around, boxOf, platesOf, regionOf, useLamps } from "./shared.js"
import "./network.css"

const HOME = 34 // merkez kulesinin ili: adı kürenin üstüne yazılır
const PAD = { top: 22, bottom: 40, side: 10, snug: true }, METRIC = "abonelik"
const tip = (hit) => tipOf(hit, NOW, METRIC, province, (p) => candidatesFor(p).length)
/** Ekrana gelince true olur ve öyle kalır: telefonda aşağıdaki kart, görülmeden sahne kurmaz */
function useSeen() {
  const ref = useRef(null), [seen, setSeen] = useState(false)
  useEffect(() => { const o = new IntersectionObserver((x) => x.some((e) => e.isIntersecting) && (setSeen(true), o.disconnect()), { rootMargin: "120px" }); o.observe(ref.current); return () => o.disconnect() }, [])
  return [ref, seen]
}

/** list: süzgeçte kalan bayiler · region: seçili bölge */
export function Inset({ list, region }) {
  const [ref, seen] = useSeen(), [clock] = useState(() => createClock(0)), all = useSel(dealers), places = useSel(provinces), [lamps, rev] = useLamps(METRIC), as = view.use((v) => v.dealer), own = as ? all[0] : null, part = !own && list.length < all.length
  const only = useMemo(() => (part ? { ids: new Set(list.map((d) => d.id)), plates: new Set(list.map((d) => d.plate)) } : null), [list, part])
  const see = useMemo(() => ({ metric: METRIC, region: region ?? null, plate: null, dealer: null, as: own?.plate ?? null, regionOf, only }), [region, own?.plate, only])
  const focus = useMemo(() => (own ? { box: around(lamps, own.id, 0.9), max: 3.4 } : region ? { box: boxOf(platesOf(region)), max: 2.6 } : part && list.length ? { box: boxOf([...only.plates]), max: 2.6 } : null), [own?.id, region, part, only, lamps]) // eslint-disable-line
  const tags = useMemo(() => {
    const big = [...list].sort((a, b) => b.live - a.live), tag = (d, text, v, at = `bayi:${d.id}`) => ({ key: d.id, at, text, note: num(v), kind: "ad" })
    if (own || part) return big.slice(0, 4).map((d) => tag(d, d.name, d.live))
    return places.filter((p) => p.live).sort((a, b) => b.live - a.live).slice(0, 3).map((p) => tag(big.find((d) => d.plate === p.plate), p.name, p.live, p.plate === HOME ? "merkez" : undefined)) // il adı, ilin en uzun çubuğunun üstünde
  }, [list, places, own, part])
  const pick = useCallback((hit) => { if (hit.id) openDealer(hit.id); else if (hit.plate && !as) go("ag", { il: hit.plate }) }, [as])
  return (
    <div ref={ref} className="ag-ic">
      {seen && <Relief inset clock={clock} see={see} focus={focus} pad={PAD} tags={tags} onPick={pick} tipOf={tip} rev={rev} label={`Bayi ağı haritası: ${num(list.length)} bayi. Oklarla bayiler arasında gezin, Enter ile açın.`} />}
      <ul className="fv-lej"><li><span className="ag-boy" aria-hidden="true">{[35, 62, 100].map((h) => <b key={h} style={{ height: `${h}%` }} />)}</span>Abonelik</li><li><i data-tip="nokta" style={{ "--r": "var(--ty-light)" }} />Büyüyen</li><li><i data-tip="nokta" style={{ "--r": "var(--ag-kul)" }} />Küçülen</li><li><i className="ag-bos" />Boş il</li></ul>
    </div>
  )
}
