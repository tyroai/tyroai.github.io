// Masa: kimliğin yaşadığı yüzeyler tek lambanın altında. Adres: #/masa · #/masa/surumler?no=4
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import ArrowLeft01Icon from "@hugeicons/core-free-icons/ArrowLeft01Icon"
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon"
import GridViewIcon from "@hugeicons/core-free-icons/GridViewIcon"
import { Button, clamp, Dock, isCalm, Menu, Segmented, toast, useKeys, usePhone, useSize, useTheme } from "@tyro/ui"
import { PALETTES, pal } from "../brand/index.js"
import { surfaceSvg } from "../cards/index.jsx"
import { cancelField, changesOf, commitField, contentOf, identityAt, KEY_LABEL, seal, setDesign, setPhoto, typeField, useIdentity, useView, view } from "../state/index.js"
import { createLamp } from "../desk/lamp.js"
import { caretIn } from "../desk/echo.js"
import { DeskCtx } from "../desk/Item.jsx"
import { BadgeThing, CardThing, MailThing, PhoneThing, Plate } from "../desk/Things.jsx"
import { Envelope, wax, waxSpec } from "../desk/Envelope.jsx"
import { flood, setAt, SETS, wear } from "../desk/sets.js"
import { Seals } from "../desk/Seals.jsx"
import "./Desk.css"

// Yerler: masanın oranı, eğim (derece), boy katsayısı. side: ip kenardan girer
const WIDE = { imza: { x: 0.262, y: 0.545, rot: -1.4, k: 1 }, telefon: { x: 0.637, y: 0.375, rot: 3, k: 1 }, yaka: { x: 0.868, y: 0.315, rot: -4, k: 1 }, kart: { x: 0.52, y: 0.775, rot: -6.5, k: 1 }, zarf: { x: 0.818, y: 0.755, rot: 2.2, k: 1 }, kure: { x: 0.945, y: 0.6, rot: 0, k: 1 }, isimlik: { x: 0.03, y: 0.112, rot: 0, k: 1 } }
const TALL = { imza: { x: 0.5, y: 0.229, rot: -1, k: 0.63 }, telefon: { x: 0.265, y: 0.503, rot: -3, k: 0.8 }, yaka: { x: 0.745, y: 0.454, rot: 4, k: 0.82, side: true }, kart: { x: 0.655, y: 0.620, rot: 4, k: 0.74 }, zarf: { x: 0.43, y: 0.764, rot: -2.4, k: 0.9 }, kure: { x: 0.87, y: 0.719, rot: 0, k: 0.94 }, isimlik: { x: 0.045, y: 0.050, rot: 0, k: 0.78 } }
let opened = false

export default function Desk({ parts, query, go }) {
  const me = useIdentity(), v = useView(), phone = usePhone(), [theme] = useTheme(), dark = theme === "dark"
  const history = parts[1] === "surumler", peek = history && query.no ? +query.no : null, shown = peek ? identityAt(me.id, peek) : me
  const lamp = useMemo(createLamp, []), stage = useRef(null), sky = useRef(null), press = useRef(null), file = useRef(null), typing = useRef(null)
  const [box, size] = useSize(), [caret, setCaret] = useState(null)
  const u = phone ? size.w / 390 : clamp(Math.min(size.w / 1200, size.h / 800), 0.44, 1.75)
  const base = phone ? TALL : WIDE, spots = useMemo(() => Object.fromEntries(Object.entries(base).map(([k, s]) => [k, { ...s, ...(phone ? null : v.desk[k]) }])), [base, phone, v.desk])
  const moved = !phone && Object.keys(v.desk).length > 0

  useLayoutEffect(() => { if (!opened) lamp.rise(); opened = true; lamp.mount(stage.current); if (size.w) lamp.resize(size.w, size.h, u) }, [lamp, size.w, size.h, u])
  useEffect(() => () => lamp.stop(), [lamp])
  useEffect(() => lamp.listen((p, t, dt, lit) => { if (lit) { sky.current.style.setProperty("transform", `translate3d(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px,0)`); stage.current.querySelector(".sgm-night").style.transform = `translate3d(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px,0)` } return false }), [lamp])
  // Telefonda lamba ekranda durur, masa altından kayar: gölgeler kaydırdıkça döner
  useEffect(() => { const s = stage.current.closest(".ty-view"); if (!phone || !s) { lamp.home(dark ? 0.3 : 0.16, dark ? 0.02 : -0.12); return undefined } const f = () => lamp.home(0.12, (s.scrollTop - 40) / Math.max(1, stage.current.offsetHeight)); f(); s.addEventListener("scroll", f, { passive: true }); return () => s.removeEventListener("scroll", f) }, [phone, lamp, size.h, dark])

  const save = useCallback((id, at) => { if (id !== "kure") view.set((s) => ({ ...s, desk: { ...s.desk, [id]: at } })) }, [])
  const edit = useCallback((key, index) => { const i = stage.current.querySelector(`[data-k="${key}"] input`); if (!i) return; i.focus({ preventScroll: true }); i.setSelectionRange(index, index); setCaret({ key, index }) }, [])
  const bind = (k) => ({
    readOnly: !!peek, onChange: (e) => { typeField(me.id, k, e.target.value); setCaret({ key: k, index: e.target.selectionStart }) }, onSelect: (e) => document.activeElement === e.target && setCaret({ key: k, index: e.target.selectionStart }),
    onFocus: () => { typing.current = k; if (peek) go("masa") }, onBlur: () => { typing.current = null; setCaret(null); const undo = commitField(me.id, k); if (undo) toast(`${KEY_LABEL[k]} her yerde değişti`, { undo }) },
    onKeyDown: (e) => { if (e.key === "Enter") e.currentTarget.blur(); if (e.key === "Escape") { e.stopPropagation(); e.preventDefault(); cancelField(); e.currentTarget.blur() } },
  })
  // Yankı imleci: yazarken her yüzeyde aynı harfin yanında durur
  useLayoutEffect(() => {
    for (const o of lamp.items.values()) {
      const n = o.body.querySelector(":scope > .sgm-echo"), at = caret && o.id !== "isimlik" ? caretIn(o.body, shown[caret.key] ?? "", caret.index, o.rot) : null
      n.hidden = !at
      if (at) { n.style.transform = `translate(${at.x}px,${at.y - at.h / 2}px)`; n.style.height = `${at.h}px`; n.getAnimations().forEach((a) => { a.currentTime = 0 }) }
    }
  }, [caret, shown, lamp])

  const change = (patch, text, from) => { if (history) go("masa"); let undo; flood(stage.current, from, () => { undo = setDesign(me.id, patch) }); setTimeout(() => toast(text, { undo: () => flood(stage.current, {}, undo) }), 60) }
  const dye = (id, e) => { if (id === me.palette) return; const r = e.currentTarget.getBoundingClientRect(); change({ palette: id }, pal(id).label, { x: r.left + r.width / 2, y: r.top + r.height / 2 }) }
  const at = setAt(me), dress = (d) => { const s = SETS[(at + d + SETS.length) % SETS.length]; change(wear(s), s.label, { dir: Math.sign(d) }) }
  const warm = useRef(0), heat = (id) => { const run = ++warm.current, l = ["cover", "badge", "card-back", "post"]; const f = () => { const s = l.shift(); if (!s || run !== warm.current) return; surfaceSvg({ ...me, palette: id }, s); setTimeout(f, 30) }; setTimeout(f, 90) }
  const photo = async (f) => { if (!f?.type?.startsWith("image/")) return; try { toast("Fotoğraf her yerde değişti", { undo: await setPhoto(me.id, f) }) } catch { toast("Bu görsel açılamadı", { tone: "bad" }) } }
  // Mühür: "hazir" → basılacak balmumu (eksik varsa null), "bas" → kayda geçir
  const commit = (step) => {
    if (history) go("masa")
    if (me.missing.length) { if (step === "hazir") { const k = me.missing[0]; toast(`${KEY_LABEL[k] ?? k} eksik`, { action: { label: "Tamamla", run: () => (k === "role" || k === "name" ? edit(k, 0) : go(`imza/${k}`)) } }) } return null }
    if (step === "hazir") return waxSpec(me.id, contentOf(me.id), Math.max(0, me.seal?.no ?? 0) + 1)
    const l = changesOf(me.id).map((c) => c.label), r = seal(me.id, l.length ? l.slice(0, 2).join(", ") : "Yenilendi")
    if (r) setTimeout(() => toast(`Sürüm ${r.no} yayında`, { undo: r.undo }), 900)
    return r
  }
  const stamp = () => {
    if (document.activeElement?.closest?.(".sgm-plate")) document.activeElement.blur()
    const go2 = () => { const d = stage.current?.querySelector('[data-drop][aria-pressed="true"]') ?? document.querySelector('.sgm + .ty-dock [data-drop][aria-pressed="true"]'), r = d?.getBoundingClientRect(); press.current?.(r?.width ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null) }
    // Telefonda zarf aşağıda kalır: önce göze getir, sonra bas
    const s = stage.current.closest(".ty-view"), z = stage.current.querySelector('[data-id="zarf"]')?.getBoundingClientRect(), gap = phone && s && z ? z.top + z.height / 2 - innerHeight * 0.44 : 0
    if (Math.abs(gap) < 40) return go2()
    s.scrollBy({ top: gap, behavior: isCalm() ? "auto" : "smooth" })
    return void setTimeout(go2, isCalm() ? 30 : 620)
  }
  useKeys({ m: stamp, "[": () => dress(-1), "]": () => dress(1) })

  const p = pal(shown.palette, dark), cracks = peek ? 0 : Math.min(5, me.changed.length), sealed = peek ? shown.seal : me.seal
  const ctx = { me: shown, go, lamp, spots, save, edit, dark, fields: { name: shown.name, [shown.lang === "en" ? "roleEn" : "role"]: (shown.lang === "en" ? shown.roleEn : shown.role) || "\u0000" } }
  const dock = (
    <Dock flow={phone} label="Masa">
      <span className="sgm-drops" data-light="paletler" role="group" aria-label="Palet">{PALETTES.map((x) => { const q = pal(x.id, dark); return <button key={x.id} type="button" data-drop aria-label={x.label} data-tip={x.label} aria-pressed={me.palette === x.id} style={{ "--a": pal(x.id).accent, "--b": q.second }} onPointerEnter={() => heat(x.id)} onClick={(e) => dye(x.id, e)} /> })}</span>
      <hr />
      <Button kind="ghost" icon={ArrowLeft01Icon} tip="Önceki takım" tipKey="[" onClick={() => dress(-1)} />
      <Menu side="top" align="center" label="Takım" items={SETS.map((s, i) => ({ id: s.id, label: s.label, on: i === at, run: () => i !== at && dress(i - at) }))}><Button kind="ghost" className="sgm-set">{SETS[at].label}</Button></Menu>
      <Button kind="ghost" icon={ArrowRight01Icon} tip="Sonraki takım" tipKey="]" onClick={() => dress(1)} />
      <hr />
      <Segmented size="sm" label="Dil" value={me.lang} options={[{ id: "tr", label: "TR" }, { id: "en", label: "EN" }]} onChange={(lang) => change({ lang }, lang === "en" ? "İngilizce" : "Türkçe", { dir: lang === "en" ? 1 : -1 })} />
      {moved && <Button kind="ghost" icon={GridViewIcon} tip="Masayı topla" onClick={() => { const old = v.desk; view.set((s) => ({ ...s, desk: {} })); toast("Masa toplandı", { undo: () => view.set((s) => ({ ...s, desk: old })) }) }} />}
      <span data-light="muhurle" onPointerEnter={() => wax(waxSpec(me.id, contentOf(me.id), (me.seal?.no ?? 0) + 1))}><Button kind="ink" tip={me.changed.length ? `${me.changed.length} değişikliği yayına al` : "Yeniden yayına al"} tipKey="M" onClick={stamp}>Mühürle</Button></span>
    </Dock>
  )
  return (
    <DeskCtx.Provider value={ctx}>
      <section ref={(n) => { stage.current = n; box.current = n }} className="ty-stage sgm" data-peek={peek || undefined} aria-label="Masa" style={{ fontSize: `${16 * u}px`, "--u": u, "--ground": p.ground, "--tint": p.tint, "--deep": dark ? "#000" : pal(shown.palette).ink, "--accent": p.accent, "--ink": p.ink }}
        onPointerMove={(e) => e.pointerType !== "touch" && lamp.point(e.clientX, e.clientY)} onPointerLeave={() => lamp.rest()}
        onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); photo(e.dataTransfer.files[0]) }}>
        <div className="sgm-ground sg-desk"><i ref={sky} className="sgm-pool" /></div>
        {size.w > 0 && <div key={phone ? "tel" : "masa"} className="sgm-things">
          <Style spots={spots} />
          <MailThing /><Envelope seal={sealed} cracks={cracks} onCommit={commit} api={press} /><PhoneThing /><CardThing /><BadgeThing onPhoto={() => file.current.click()} /><Plate bind={bind} />
        </div>}
        <div className="sgm-air"><i className="sgm-night" /></div>
        {!phone && dock}
        <input ref={file} type="file" accept="image/*" hidden onChange={(e) => { photo(e.target.files[0]); e.target.value = "" }} />
      </section>
      {phone && dock}
      <Seals open={history} me={me} peek={peek} onPeek={(no) => flood(stage.current, {}, () => go("masa/surumler", no ? { no } : null, { replace: true }))} onClose={() => (peek ? flood(stage.current, {}, () => go("masa", null, { replace: true })) : go("masa"))} />
    </DeskCtx.Provider>
  )
}
/** Nesnelerin boy katsayısı (yerleşime göre) */
const Style = ({ spots }) => <style>{Object.entries(spots).map(([k, s]) => `.sgm [data-id="${k}"]{font-size:${s.k}em}`).join("")}</style>

