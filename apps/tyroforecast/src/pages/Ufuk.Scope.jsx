// Süzgeç üst şeritte durur: kırıntının devamı gibi okunur (Ufuk · Dış Cephe · Ege). Telefonda tek düğme, taşlı pencere.
import { useLayoutEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import FilterHorizontalIcon from "@hugeicons/core-free-icons/FilterHorizontalIcon"
import { Button, Chip, Pop, Select } from "@tyro/ui"
import { FAMILIES, PRODUCTS, REGIONS } from "../state/index.js"

export function Scope({ sel, onSel, phone }) {
  const [bar, setBar] = useState(null), [open, set] = useState(false), ref = useRef(null), n = [sel.family, sel.region, sel.code].filter(Boolean).length
  useLayoutEffect(() => setBar(document.querySelector(".ty-top-mid")), [])
  if (!bar) return null
  const items = PRODUCTS.filter((p) => !sel.family || p.family === sel.family)
  if (!phone) return createPortal(
    <div className="uf-scope">
      <Select size="sm" label="Aile" all="Bütün aileler" options={FAMILIES} value={sel.family} onChange={(v) => onSel({ family: v ?? undefined, ...(v ? null : { code: undefined }) })} />
      <Select size="sm" label="Bölge" all="Türkiye" options={REGIONS} value={sel.region} onChange={(v) => onSel({ region: v ?? undefined })} />
      <Select size="sm" label="Ürün" all="Bütün ürünler" options={items.map((p) => ({ id: p.code, label: p.name, hint: p.code }))} value={sel.code} onChange={(v) => onSel({ code: v ?? undefined })} />
    </div>, bar)
  const row = (label, list, on, pick) => <div role="group" aria-label={label} className="uf-chips">{list.map((x) => <Chip key={x.id} on={on === x.id} onClick={() => pick(on === x.id ? undefined : x.id)}>{x.label}</Chip>)}</div>
  return createPortal(
    <div className="uf-scope" data-phone>
      <span ref={ref}><Button kind="ghost" icon={FilterHorizontalIcon} aria-label={n ? `Süzgeç, ${n} seçili` : "Süzgeç"} aria-expanded={open} lit={n > 0} onClick={() => set((v) => !v)} />{n > 0 && <i>{n}</i>}</span>
      <Pop anchor={ref} open={open} onClose={() => set(false)} align="end" pad label="Süzgeç" width="21rem">
        {row("Bölge", REGIONS.map((x) => ({ id: x, label: x })), sel.region, (region) => onSel({ region }))}<hr />
        {row("Aile", FAMILIES.map((x) => ({ id: x, label: x })), sel.family, (family) => onSel({ family, code: undefined }))}
        {sel.family && <><hr />{row("Ürün", items.map((p) => ({ id: p.code, label: p.name })), sel.code, (code) => onSel({ code }))}</>}
      </Pop>
    </div>, bar)
}
