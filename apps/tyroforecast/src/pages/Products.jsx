// Ürünler: sis içinde 21 sırt. Aynı arazinin iki yüzü: zamanda (sırtlar) ya da bölgelerde (kabartma: tepe artan, çukur düşen). En önde, sorulanın cevabı durur.
import "./Ufuk.css"
import "./Products.css"
import { useCallback, useEffect, useMemo, useState } from "react"
import MountainIcon from "@hugeicons/core-free-icons/MountainIcon"
import MapsIcon from "@hugeicons/core-free-icons/MapsIcon"
import { Delta, Dock, Hero, Num, Segmented, Select, Stage, pct, slug, useKeys, usePhone, useRoute } from "@tyro/ui"
import { PRODUCTS, REGIONS, fmt, numOf, openProduct, usePlan, useScope, useView, view } from "../state/index.js"
import { Scope } from "./Ufuk.Scope.jsx"
import { Ridges } from "./Products.Ridges.jsx"

/** En öndeki sırt sorunun cevabıdır */
const SORTS = {
  buyuk: { label: "Büyük", tip: "Satışa göre", by: (r) => -r.value },
  buyuyen: { label: "Büyüyen", tip: "Son 13 hafta, ton", by: (r) => -r.pulse },
  dusen: { label: "Düşen", tip: "Son 13 hafta, ton", by: (r) => r.pulse },
  belirsiz: { label: "Belirsiz", tip: "Işığın genişliği", by: (r) => -r.width },
}
export default function Products() {
  const w = usePlan(), [sel, setSel] = useScope(), { unit, months } = useView(), { parts, query, go } = useRoute("ufuk"), phone = usePhone(), [spot, setSpot] = useState(null)
  const place = query.gorunum === "kabartma", sort = SORTS[query.sira] ? query.sira : "buyuk", mark = query.mercek ?? parts[1] ?? "", lens = PRODUCTS.some((p) => p.code === mark.split(".")[0]) ? mark : null, f = fmt(unit), { family, region, code } = sel
  const rows = useMemo(() => w.products(unit, months, region).map((r) => ({ ...r, out: !!(family && r.family !== family) })).sort((a, b) => a.out - b.out || SORTS[sort].by(a) - SORTS[sort].by(b)), [w, unit, months, region, family, sort])
  const put = (patch) => go(parts.join("/"), { ...query, ...patch }, { replace: true })
  const open = useCallback((c, r) => openProduct(c, r ?? region), [region])
  const held = useMemo(() => { const [c, r] = (lens || "").split("."); return c ? { code: c, region: REGIONS.find((x) => slug(x) === r) } : code ? { code } : null }, [lens, code])
  const cell = spot ?? held, row = cell && rows.find((r) => r.code === cell.code), part = place && cell?.region && w.total({ code: cell.code, region: cell.region }, unit, months)
  useKeys({ escape: () => { if (lens || (!spot && !code)) return false; setSpot(null); if (code) setSel({ code: undefined }); return undefined } })
  useEffect(() => { setSpot(null) }, [place])
  const measure = useCallback((r) => (sort === "belirsiz" ? `±${pct(r.width)}` : sort === "buyuk" ? f(r.value) : <Delta v={r.pulse} digits={0} />), [sort, unit]) // eslint-disable-line
  const t = part || row || w.total({ family, region }, unit, months), pick = useCallback((to) => setSpot((p) => (p?.code === to?.code && p?.region === to?.region ? p : to)), [])

  return (
    <>
      <Scope sel={sel} onSel={setSel} phone={phone} />
      <Stage className="ur-stage" data-lens={(!!lens && !phone) || undefined} height={phone ? "calc(100dvh - 3.375rem)" : "max(35rem, calc(100dvh - 4.375rem))"}>
        <Ridges {...{ w, rows, unit, months, region, cell, place, sort, measure, phone }} lens={!!lens} onCell={pick} onOpen={open} onRegion={(r) => setSel({ region: r === region ? undefined : r })} />
        <Hero sub={<><span className="uf-name">{months} ayda beklenen</span><span data-tip="Geçen yıla göre"><Delta v={t.yoy} /></span><span className="ty-tab" data-tip="On olasılıktan sekizi bu arada">{f(t.lo)} – {f(t.hi)}</span>{row && <b className="ur-who">{row.name}{part && `, ${cell.region}`}</b>}</>}><Num className="ty-big" v={t.mid} {...numOf(unit)} digits={unit === "lira" && t.mid >= 1e9 ? 2 : undefined} still={!!spot} /></Hero>
        <Dock>
          <Segmented label="Görünüm" value={place ? "kabartma" : "sirt"} onChange={(v) => put({ gorunum: v === "kabartma" ? v : undefined })} options={[{ id: "sirt", icon: MountainIcon, tip: "Zamanda" }, { id: "kabartma", icon: MapsIcon, tip: "Bölgelerde" }]} />
          <hr />
          <span className="ur-sort" data-light="siralama">{phone ? <Select size="sm" label="Sırala" value={sort} onChange={(v) => put({ sira: v === "buyuk" ? undefined : v })} options={Object.entries(SORTS).map(([id, s]) => ({ id, label: s.label }))} />
            : <Segmented label="Sırala" value={sort} onChange={(v) => put({ sira: v === "buyuk" ? undefined : v })} options={Object.entries(SORTS).map(([id, s]) => ({ id, label: s.label, tip: s.tip }))} />}</span>
          <hr />
          <Segmented label="Ufuk" value={months} onChange={(m) => view.set({ months: m })} options={[3, 6, 12].map((id) => ({ id, label: phone ? String(id) : `${id} ay`, tip: phone ? `${id} ay` : undefined }))} />
          <hr />
          <Segmented label="Birim" value={unit} onChange={(u) => view.set({ unit: u })} options={[{ id: "lira", label: "₺" }, { id: "ton", label: "ton" }]} />
        </Dock>
      </Stage>
    </>
  )
}
