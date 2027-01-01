// Renk seçici: dokuz palet, tyro ürünlerinin renkleri ve kişinin kendi rengi. Kendi rengi okunmayacaksa usulca düzeltilir, ne yaptığı görünür.
import { useEffect, useRef, useState } from "react"
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon"
import ColorPickerIcon from "@hugeicons/core-free-icons/ColorPickerIcon"
import PlusSignIcon from "@hugeicons/core-free-icons/PlusSignIcon"
import { Button, Icon, Pop } from "@tyro/ui"
import { FAMILY, fromLch, gentle, lch, ownHex, ownId, pal, PALETTES } from "../brand/index.js"
import "./edit.css"

/** Palet karosu: zemini, vurgusu, eşliği ve mürekkebi gerçek yerinde; küçük bir imza gibi okunur */
const Tile = ({ id, on, dark, onPick }) => { const p = pal(id, dark); return <button type="button" role="radio" aria-checked={on} aria-label={p.label} className="sgy-tile" onClick={() => onPick(id)}><span style={{ background: p.ground }}><i style={{ background: p.accent }} /><b style={{ background: p.ink }} /><b style={{ background: p.second }} /><u style={{ background: p.tint }} /></span>{p.label}</button> }
const HUES = Array.from({ length: 13 }, (_, k) => fromLch(0.6, 0.17, k * 30)).join(",")

/**
 * value: palet kimliği · onPick(id, etiket): karar, tek adım · onTry(id): çevirirken canlı (yoksa yalnız bırakınca)
 * dark: karolar koyu karşılığıyla
 */
export function Colors({ value, dark, onPick, onTry }) {
  const own = ownHex(value), [hex, setHex] = useState(own ?? pal(value).accent), [text, setText] = useState(null), q = lch(hex), g = gentle(hex), drag = useRef(false)
  const [hue, setHue] = useState(q.h)
  // Dışarıdan değişince (geri al, başka karo) çark yerine döner; griye inince renk açısı unutulmaz
  useEffect(() => { if (drag.current) return; const h = ownHex(value) ?? pal(value).accent; setHex(h); setText(null); const n = lch(h); if (n.c > 0.02) setHue(n.h) }, [value])
  const c = q.c < 0.05 ? 0.15 : q.c
  const roll = (h6) => { drag.current = true; setHex(h6); onTry?.(ownId(h6)) }
  const done = (h6 = hex) => { if (!drag.current && h6 === own) return; drag.current = false; const id = ownId(h6); onPick(id, pal(id).label) }
  const type = (v) => { const t = v.trim().replace(/^#?/, "#").slice(0, 7); setText(t); const full = /^#[0-9a-f]{3}$/i.test(t) ? `#${[...t.slice(1)].map((x) => x + x).join("")}` : t; if (/^#[0-9a-f]{6}$/i.test(full)) { setHex(full.toLowerCase()); const n = lch(full); if (n.c > 0.02) setHue(n.h); return full.toLowerCase() } return null }
  const range = { onPointerUp: () => done(), onKeyUp: () => done(), onBlur: () => drag.current && done() }
  return (
    <div className="sgy-colors">
      <div className="sgy-tiles" role="radiogroup" aria-label="Palet">{PALETTES.map((p) => <Tile key={p.id} id={p.id} dark={dark} on={value === p.id} onPick={(id) => id !== value && onPick(id, p.label)} />)}</div>
      <div className="sgy-family" role="radiogroup" aria-label="tyro ürün renkleri">{FAMILY.map((f) => <button key={f.id} type="button" role="radio" aria-checked={value === f.id} aria-label={`tyro ${f.label}`} data-tip={`tyro ${f.label}`} style={{ "--c": f.hex }} onClick={() => value !== f.id && onPick(f.id, f.label)} />)}</div>
      <section className="sgy-own" data-on={!!own || undefined} aria-label="Kendi rengin">
        <header><b>Kendi rengin</b>
          <label className="sgy-hex"><i style={{ background: hex }} /><input aria-label="Renk kodu" spellCheck={false} value={text ?? hex} onChange={(e) => type(e.target.value)} onFocus={(e) => e.target.select()} onBlur={(e) => { const h = type(e.target.value); setText(null); if (h && h !== (own ?? pal(value).accent)) { drag.current = true; done(h) } }} onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()} /></label>
          {"EyeDropper" in window && <Button kind="ghost" icon={ColorPickerIcon} tip="Ekrandan al" onClick={async () => { try { const r = await new window.EyeDropper().open(); const h = type(r.sRGBHex.startsWith("#") ? r.sRGBHex : `#${r.sRGBHex.match(/\d+/g).slice(0, 3).map((n) => (+n).toString(16).padStart(2, "0")).join("")}`); if (h) { drag.current = true; done(h) } } catch { /* vazgeçti */ } }} />}
        </header>
        <input className="sgy-range" type="range" min="0" max="360" step="2" value={Math.round(hue)} aria-label="Renk" style={{ "--track": `linear-gradient(90deg, ${HUES})`, "--dot": fromLch(0.6, 0.17, hue) }} onChange={(e) => { const h = +e.target.value; setHue(h); roll(fromLch(q.c < 0.05 ? 0.58 : q.l, c, h)) }} {...range} />
        <input className="sgy-range" type="range" min="30" max="80" step="1" value={Math.round(Math.min(80, Math.max(30, q.l * 100)))} aria-label="Açıklık" style={{ "--track": `linear-gradient(90deg, ${[0.3, 0.42, 0.55, 0.68, 0.8].map((l) => fromLch(l, c, hue)).join(",")})`, "--dot": hex }} onChange={(e) => roll(fromLch(+e.target.value / 100, c, hue))} {...range} />
        {g.moved && <p className="sgy-gentle"><i style={{ background: hex }} /><Icon of={ArrowRight01Icon} size={14} /><i style={{ background: g.hex }} />Beyazda okunsun diye koyulaştı</p>}
      </section>
    </div>
  )
}

/** İmza dokunda bugünkü rengi gösteren damla: seçiciyi olduğu yerde açar */
export function PaintDrop({ value, dark, onPick, onTry, side = "top" }) {
  const ref = useRef(null), [open, set] = useState(false), p = pal(value, dark)
  return <span data-light="renk">
    <button ref={ref} type="button" className="sgy-paint" aria-label={`Renk, ${p.label}`} aria-expanded={open} data-tip="Renk" onClick={() => set((v) => !v)}><i style={{ background: p.accent }} /><i style={{ background: p.second }} /></button>
    <Pop anchor={ref} open={open} onClose={() => set(false)} side={side} align="center" pad width="21rem" label="Renk"><Colors value={value} dark={dark} onPick={onPick} onTry={onTry} /></Pop>
  </span>
}
/** Renk çarkını açan damla: Masa ve Sosyal doklarında paletlerin sonunda durur. Kendi rengi seçiliyse onu gösterir */
export function OwnDrop({ value, dark, onPick, onTry, className = "", side = "top" }) {
  const ref = useRef(null), [open, set] = useState(false), own = ownHex(value)
  return <>
    <button ref={ref} type="button" className={`sgy-drop ${className}`} aria-label="Kendi rengin" aria-pressed={!!own} aria-expanded={open} data-tip="Kendi rengin" style={own ? { "--c": pal(value, dark).accent } : undefined} onClick={() => set((v) => !v)}>{own ? <i /> : <Icon of={PlusSignIcon} size={13} />}</button>
    <Pop anchor={ref} open={open} onClose={() => set(false)} side={side} align="center" pad width="21rem" label="Renk"><Colors value={value} dark={dark} onPick={onPick} onTry={onTry} /></Pop>
  </>
}
