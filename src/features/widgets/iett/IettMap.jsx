import { useEffect, useRef, useState } from "react"
import maplibregl from "maplibre-gl"
import "maplibre-gl/dist/maplibre-gl.css"
import { useTheme } from "@/hooks/useTheme"
import { cn } from "@/lib/utils"
import "./iettMap.css"

// Harita altlığı: OpenFreeMap (ücretsiz, anahtarsız, ticari kullanıma açık; OpenStreetMap verisi).
const STYLE = (dark) => `https://tiles.openfreemap.org/styles/${dark ? "dark" : "positron"}`
const BUS_SVG =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 17v2M18 17v2"/><rect x="4" y="3" width="16" height="14" rx="3"/><path d="M4 11h16M8 14h.01M16 14h.01"/></svg>'
const EMPTY_LINE = { type: "Feature", geometry: { type: "LineString", coordinates: [] } }
const line = (coords) => ({
  ...EMPTY_LINE,
  geometry: { ...EMPTY_LINE.geometry, coordinates: coords ?? [] },
})

function el(className, html) {
  const node = document.createElement("div")
  node.className = className
  node.innerHTML = html
  return node
}

/** Paletin üç tonu (çizgi için CSS değişkenlerinden; harita CSS değişkeni okumaz). */
function brand() {
  const css = getComputedStyle(document.documentElement)
  const v = (n, d) => css.getPropertyValue(n).trim() || d
  return { from: v("--brand-via", "#dd2a7b"), to: v("--brand-text", "#8134af") }
}

/**
 * İETT'nin mini haritası — durak iğnesi (adıyla), varsa hat numaralı otobüs ve otobüsten durağa
 * kalan yol (palet degradesi), güzergahın gerisi soluk. Etkileşimsiz (pencerede kaydırmayla
 * çekişmesin). Kod tembel: yalnız harita gösterilince iner. WebGL yoksa ya da altlık yüklenmezse
 * `onFail` çağrılır, harita yerini bırakır.
 */
export default function IettMap({ stop, bus, route, path, label, className, onFail, children }) {
  const box = useRef(null)
  const map = useRef(null)
  const marks = useRef({ stop: null, bus: null })
  const { theme } = useTheme()
  const dark = theme === "dark"
  const [ready, setReady] = useState(false)

  // Harita bir kez kurulur; tema değişince stil değişir.
  useEffect(() => {
    if (!box.current) return undefined
    let m
    try {
      m = new maplibregl.Map({
        container: box.current,
        style: STYLE(dark),
        center: [stop.lon, stop.lat],
        zoom: 15.4,
        interactive: false,
        attributionControl: false,
        fadeDuration: 0,
      })
    } catch {
      onFail?.()
      return undefined
    }
    map.current = m
    m.on("error", (e) => {
      if (!m.loaded() && e?.error?.status !== 404) onFail?.()
    })
    m.on("load", () => setReady(true))
    return () => {
      m.remove()
      map.current = null
      setReady(false)
    }
    // Stil ve kaynaklar aşağıdaki etkilerde güncellenir; kurulum yalnız kutu ve temayla.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dark])

  // Çizgiler ve işaretler.
  useEffect(() => {
    const m = map.current
    if (!m || !ready) return
    const c = brand()
    if (!m.getSource("route")) {
      m.addSource("route", { type: "geojson", data: line(route) })
      m.addLayer({
        id: "route",
        type: "line",
        source: "route",
        paint: { "line-color": dark ? "#55555f" : "#c8c8d2", "line-width": 4 },
        layout: { "line-cap": "round", "line-join": "round" },
      })
      m.addSource("live", { type: "geojson", lineMetrics: true, data: line(path) })
      m.addLayer({
        id: "live",
        type: "line",
        source: "live",
        paint: {
          "line-width": 5,
          "line-gradient": ["interpolate", ["linear"], ["line-progress"], 0, c.from, 1, c.to],
        },
        layout: { "line-cap": "round", "line-join": "round" },
      })
    } else {
      m.getSource("route").setData(line(route))
      m.getSource("live").setData(line(path))
    }
    const stopEl =
      marks.current.stop?.getElement() ??
      el("iett-mk-stop", '<span class="iett-mk-pin"></span><span class="iett-mk-name"></span>')
    stopEl.querySelector(".iett-mk-name").textContent = label
    if (!marks.current.stop)
      marks.current.stop = new maplibregl.Marker({
        element: stopEl,
        anchor: "top",
        offset: [0, -11],
      })
        .setLngLat([stop.lon, stop.lat])
        .addTo(m)
    else marks.current.stop.setLngLat([stop.lon, stop.lat])
    if (bus) {
      const busEl =
        marks.current.bus?.getElement() ??
        el("iett-mk-bus", `<span class="iett-mk-glyph">${BUS_SVG}</span><b></b>`)
      busEl.querySelector("b").textContent = bus.line
      if (!marks.current.bus)
        marks.current.bus = new maplibregl.Marker({ element: busEl })
          .setLngLat([bus.lon, bus.lat])
          .addTo(m)
      else marks.current.bus.setLngLat([bus.lon, bus.lat])
      const lo = [Math.min(stop.lon, bus.lon), Math.min(stop.lat, bus.lat)]
      const hi = [Math.max(stop.lon, bus.lon), Math.max(stop.lat, bus.lat)]
      m.fitBounds([lo, hi], {
        padding: { top: 64, bottom: 36, left: 56, right: 56 },
        duration: 0,
        maxZoom: 16,
      })
    } else {
      marks.current.bus?.remove()
      marks.current.bus = null
      m.jumpTo({ center: [stop.lon, stop.lat], zoom: 15.6 })
    }
  }, [ready, dark, stop, bus, route, path, label])

  return (
    <div className={cn("iett-map", className)} data-ready={ready ? "" : undefined}>
      <div ref={box} className="iett-map-canvas" aria-hidden="true" />
      {children}
      <span className="iett-map-attr">© OpenFreeMap © OpenStreetMap</span>
    </div>
  )
}
