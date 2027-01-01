import { Children, cloneElement, isValidElement, useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import ArrowDown01Icon from "@hugeicons/core-free-icons/ArrowDown01Icon"
import Search01Icon from "@hugeicons/core-free-icons/Search01Icon"
import Tick02Icon from "@hugeicons/core-free-icons/Tick02Icon"
import { Icon } from "./Icon.jsx"
import { floatApp, useOutside } from "./lib/hooks.js"
import { byKey, keepTab, keyText, stops } from "./lib/keys.js"
import { hash } from "./lib/rng.js"
import { clamp, fold, initials, tx } from "./lib/format.js"

/** kind: ink (sayfadaki tek ana eylem) · soft · ghost · light (yalnız TYRO'nun önerisi) · danger */
export function Button({ kind = "soft", size, icon, children, tip, tipKey, lit, className = "", ...rest }) {
  const only = icon && !children
  return (
    <button type="button" className={`ty-btn ${className}`} data-kind={kind} data-size={size} data-icon={only || undefined} data-lit={lit || undefined} data-tip={tip} data-tip-k={tipKey} aria-label={only ? (rest["aria-label"] ?? tip) : undefined} {...rest}>
      {icon && <Icon of={icon} size={size === "sm" ? 15 : 17} />}{children}
    </button>
  )
}

/** options: [{ id, label, icon, tip }] ya da ["Ay", "Hafta"] */
export function Segmented({ options, value, onChange, size, label, className = "" }) {
  const list = options.map((o) => (typeof o === "string" ? { id: o, label: o } : o))
  const box = useRef(null)
  const [t, set] = useState(null)
  const measure = useCallback(() => {
    const el = box.current?.querySelector('[aria-checked="true"]')
    set(el ? { x: el.offsetLeft, w: el.offsetWidth } : null)
  }, [])
  useLayoutEffect(measure, [measure, value, list.length])
  useEffect(() => { const ro = new ResizeObserver(measure); if (box.current) ro.observe(box.current); document.fonts?.ready.then(measure); return () => ro.disconnect() }, [measure])
  const move = (e) => {
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
    if (!d) return
    e.preventDefault()
    const i = (list.findIndex((o) => o.id === value) + d + list.length) % list.length
    onChange(list[i].id)
    box.current.querySelectorAll("button")[i]?.focus()
  }
  return (
    <div ref={box} className={`ty-seg ${className}`} role="radiogroup" aria-label={label} data-size={size} onKeyDown={move}>
      {t && <span className="ty-seg-thumb" style={{ width: t.w, transform: `translateX(${t.x}px)` }} />}
      {list.map((o) => (
        <button key={o.id} type="button" role="radio" aria-checked={o.id === value} aria-label={o.label ? undefined : o.tip} tabIndex={o.id === value ? 0 : -1} data-tip={o.tip} onClick={() => onChange(o.id)}>
          {o.icon && <Icon of={o.icon} size={15} />}{o.label}
        </button>
      ))}
    </div>
  )
}

/** Küre tutamaklı kaydırıcı. mark: asıl değer (küçük çentik), origin: dolgunun başladığı yer */
export function Slider({ value, min = 0, max = 100, step = 1, onChange, onCommit, mark, origin = min, label, format }) {
  const at = (v) => clamp((v - min) / (max - min || 1), 0, 1) * 100
  const a = at(origin), b = at(value)
  // Yalnız gerçekten değişen değer işlenir (sekmeyle üstünden geçmek bir karar değildir).
  // Okla art arda basışlar tek karardır: durunca, odak gidince, kısayola basınca ya da sürgü kalkınca bir kez yazılır
  const from = useRef(null), last = useRef(value), wait = useRef(0), commit = useRef(onCommit)
  commit.current = onCommit
  const begin = () => { clearTimeout(wait.current); if (from.current == null) { from.current = value; last.current = value } }
  const end = useCallback(() => { clearTimeout(wait.current); const f = from.current; from.current = null; if (f != null && last.current !== f) commit.current?.(last.current) }, [])
  useEffect(() => end, [end])
  return (
    <span className="ty-slide">
      <input type="range" min={min} max={max} step={step} value={value} aria-label={label} aria-valuetext={format?.(value)} onChange={(e) => { last.current = Number(e.target.value); onChange(last.current) }}
        onPointerDown={onCommit && begin} onPointerUp={onCommit && end} onPointerCancel={onCommit && end} onBlur={onCommit && end}
        onKeyDown={onCommit && ((e) => (e.metaKey || e.ctrlKey ? end() : begin()))} onKeyUp={onCommit && (() => { clearTimeout(wait.current); wait.current = setTimeout(end, 480) })} />
      <span className="ty-slide-track"><span className="ty-slide-fill" style={{ left: `${Math.min(a, b)}%`, width: `${Math.abs(b - a)}%` }} /></span>
      {mark != null && <span className="ty-slide-mark" style={{ left: `${at(mark)}%` }} />}
      <span className="ty-slide-knob" style={{ left: `${b}%` }} />
    </span>
  )
}

export function Switch({ on, onChange, label, tip }) {
  return <button type="button" role="switch" aria-checked={on} aria-label={label} data-tip={tip} className="ty-switch" onClick={() => onChange(!on)} />
}

/** ↑↓ (ve Home/End) listedeki satırlarda gezer; Tab listeyi kapatır, odak açan düğmeye döner */
function stepKeys(e, close) {
  const all = [...e.currentTarget.querySelectorAll(".ty-opt:not(:disabled)")], i = all.indexOf(document.activeElement)
  const to = { ArrowDown: i + 1, ArrowUp: i < 0 ? all.length - 1 : i - 1, ...(i < 0 ? null : { Home: 0, End: all.length - 1 }) }[e.key]
  if (e.key === "Tab" && i >= 0) { e.preventDefault(); close() }
  else if (to !== undefined && all.length) { e.preventDefault(); all[(to + all.length) % all.length].focus() }
}
/** Kapalı düğmede ↓ ya da ↑ listeyi açar */
const openKeys = (open, set) => (e) => { if (!open && (e.key === "ArrowDown" || e.key === "ArrowUp")) { e.preventDefault(); set(true) } }
/** Liste açılınca odak seçili satıra, yoksa ilkine geçer (arama alanı odağı aldıysa orada kalır) */
const startAt = (el) => el && !el.contains(document.activeElement) && requestAnimationFrame(() => el.isConnected && !el.contains(document.activeElement) && (el.querySelector('.ty-opt[aria-checked="true"]') ?? el.querySelector(".ty-opt"))?.focus({ preventScroll: true }))

/**
 * Çıpaya tutunan cam. anchor: ref ya da {x, y}; side: "bottom" | "top"; align: "start" | "end" | "center"
 * Klavyeyle açılınca odak içindeki ilk denetime geçer, Tab içeride döner, oklar düğmeler arasında gezer, Esc açana döner.
 */
export function Pop({ anchor, open, onClose, children, side = "bottom", align = "start", pad, width, role = "dialog", label }) {
  const box = useRef(null)
  const [at, set] = useState({ left: -9999, top: 0 })
  // Kapanınca odak açan düğmeye döner (içerideki alan kendiliğinden odak alsa da): açılmadan önceki odak çizimde tutulur
  const opener = useRef(null)
  if (open) opener.current ??= document.activeElement
  else opener.current = null
  // İçinden açılan liste (formdaki seçici) gövdeye çizilir ama buranın parçasıdır: orada tıklamak dışarısı sayılmaz
  const inside = { current: { contains: (t) => { for (let pop = t?.closest?.(".ty-pop"); pop; pop = pop.tyAnchor?.closest?.(".ty-pop")) if (pop === box.current || box.current?.contains(pop.tyAnchor)) return true; return false } } }
  useOutside([inside, anchor?.current !== undefined ? anchor : { current: null }], onClose, open)
  useLayoutEffect(() => {
    if (!open || !box.current) return undefined
    box.current.tyAnchor = anchor?.current ?? null
    const place = () => {
      const r = anchor?.current?.getBoundingClientRect() ?? { left: anchor.x, right: anchor.x, top: anchor.y, bottom: anchor.y, width: 0 }
      const b = box.current
      if (!b) return
      const w = b.offsetWidth, h = b.offsetHeight, gap = 7
      let top = side === "top" ? r.top - h - gap : r.bottom + gap, up = side === "top"
      if (!up && top + h > innerHeight - 8 && r.top - h - gap > 8) { top = r.top - h - gap; up = true }
      if (up && top < 8) { top = r.bottom + gap; up = false }
      const left = clamp(align === "end" ? r.right - w : align === "center" ? r.left + r.width / 2 - w / 2 : r.left, 8, innerWidth - w - 8)
      set({ left, top: clamp(top, 8, Math.max(8, innerHeight - h - 8)), "--ox": `${r.left + r.width / 2 - left}px`, "--oy": up ? "100%" : "0" })
    }
    place()
    const ro = new ResizeObserver(place)
    ro.observe(box.current)
    window.addEventListener("resize", place)
    window.addEventListener("scroll", place, true)
    return () => { ro.disconnect(); window.removeEventListener("resize", place); window.removeEventListener("scroll", place, true) }
  }, [open, anchor, side, align])
  useEffect(() => {
    if (!open) return undefined
    const back = opener.current
    const f = (e) => { if (e.key === "Escape" && [...document.querySelectorAll(".ty-pop")].at(-1) === box.current) { e.stopImmediatePropagation(); onClose() } } // iç içeyken yalnız en üstteki kapanır
    document.addEventListener("keydown", f, true)
    const id = role === "dialog" && byKey("Enter", " ", "ArrowDown", "ArrowUp") && requestAnimationFrame(() => { const b = box.current; if (b && !b.contains(document.activeElement)) (b.querySelector('[aria-checked="true"], [aria-pressed="true"]') ?? stops(b)[0] ?? b).focus({ preventScroll: true }) })
    return () => { cancelAnimationFrame(id); document.removeEventListener("keydown", f, true); if (box.current?.contains(document.activeElement) || document.activeElement === document.body) back?.focus?.({ preventScroll: true }) }
  }, [open]) // eslint-disable-line
  if (!open) return null
  const keys = (e) => {
    if (role !== "dialog" || e.defaultPrevented) return
    const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key], now = document.activeElement
    if (d && now?.localName === "button" && !now.closest('[role="radiogroup"]')) { const all = stops(box.current); e.preventDefault(); all[(all.indexOf(now) + d + all.length) % all.length]?.focus() } else keepTab(e, box.current)
  }
  return createPortal(<div ref={box} tabIndex={-1} onKeyDown={keys} data-ty-app={floatApp()} className="ty-pop ty-float" role={role} aria-label={label} data-pad={pad || undefined} style={{ ...at, width }}>{children}</div>, document.body)
}

/** Düğme + menü. items: [{ id, label, icon, hint, on, tone, run }, "-"]; children: düğme öğesi */
export function Menu({ items, children, side, align, onPick, label, width }) {
  const [open, set] = useState(false)
  const ref = useRef(null)
  const trigger = isValidElement(children) ? children : <Button kind="ghost">{children}</Button>
  const shut = () => set(false)
  return (
    <>
      <span ref={ref} style={{ display: "inline-flex", minWidth: 0 }}>{cloneElement(trigger, { "aria-haspopup": "menu", "aria-expanded": open, onKeyDown: openKeys(open, set), onClick: (e) => { trigger.props.onClick?.(e); set((v) => !v) } })}</span>
      <Pop anchor={ref} open={open} onClose={shut} side={side} align={align} role="menu" label={label} width={width}>
        <div onKeyDown={(e) => stepKeys(e, shut)} ref={startAt}>
          {items.map((it, i) => (it === "-" ? <hr key={i} /> : (
            <button key={it.id ?? it.label} type="button" role={it.on === undefined ? "menuitem" : "menuitemradio"} aria-checked={it.on} className="ty-opt" data-tone={it.tone} disabled={it.disabled} onClick={() => { set(false); it.run?.(); onPick?.(it.id ?? it.label) }}>
              {it.icon && <Icon of={it.icon} />}{it.mark}<span>{it.label}</span>{keyText(it.hint) && <small>{keyText(it.hint)}</small>}{it.on && <Icon of={Tick02Icon} size={16} weight={2} />}
            </button>)))}
        </div>
      </Pop>
    </>
  )
}

/** Seçim kutusu; 9'dan çok seçenekte arama çıkar. options: [{ id, label, hint, icon }] */
export function Select({ options, value, onChange, label, placeholder = tx("Seç", "Select"), kind = "ghost", size, icon, align, multiple = false, all }) {
  const list = options.map((o) => (typeof o === "string" ? { id: o, label: o } : o))
  const [open, set] = useState(false)
  const [q, setQ] = useState("")
  const ref = useRef(null)
  const has = (id) => (multiple ? value.includes(id) : value === id)
  const picked = list.filter((o) => has(o.id))
  const text = multiple ? (!picked.length ? (all ?? placeholder) : picked.length === 1 ? picked[0].label : `${picked.length} ${tx("seçili", "selected")}`) : (picked[0]?.label ?? all ?? placeholder)
  const shown = q ? list.filter((o) => fold(`${o.label} ${o.hint ?? ""}`).includes(fold(q))) : list
  const choose = (id) => {
    if (multiple) onChange(has(id) ? value.filter((v) => v !== id) : [...value, id])
    else { onChange(id); set(false) }
  }
  const shut = () => set(false)
  return (
    <>
      <button ref={ref} type="button" className="ty-btn ty-pick" onKeyDown={openKeys(open, set)} data-kind={kind} data-size={size} data-lit={(multiple ? picked.length > 0 : all && value != null && value !== "") || undefined} aria-haspopup="listbox" aria-expanded={open} aria-label={label ? `${label}: ${text}` : undefined} onClick={() => { setQ(""); set((v) => !v) }}>
        {icon && <Icon of={icon} size={15} />}<span className="ty-cut" style={{ maxWidth: "12rem" }}>{text}</span><Icon of={ArrowDown01Icon} size={14} />
      </button>
      <Pop anchor={ref} open={open} onClose={shut} align={align} role="listbox" label={label}>
        <div onKeyDown={(e) => stepKeys(e, shut)} ref={startAt}>
          {list.length > 9 && <div style={{ padding: "0.1875rem 0.1875rem 0.375rem" }}><Find value={q} onChange={setQ} autoFocus /></div>}
          {(all != null && !q) && <button type="button" role="option" aria-selected={multiple ? !picked.length : value == null || value === ""} aria-checked={multiple ? !picked.length : value == null || value === ""} className="ty-opt" onClick={() => { onChange(multiple ? [] : null); set(false) }}><span>{all}</span></button>}
          {shown.map((o) => <button key={o.id} type="button" role="option" aria-selected={has(o.id)} aria-checked={has(o.id)} className="ty-opt" onClick={() => choose(o.id)}>{o.icon && <Icon of={o.icon} />}{o.mark}<span>{o.label}</span>{o.hint != null && <small>{o.hint}</small>}{has(o.id) && <Icon of={Tick02Icon} size={16} weight={2} />}</button>)}
          {!shown.length && <p className="ty-3 ty-s" style={{ padding: "0.625rem" }}>{tx("Sonuç yok", "No results")}</p>}
        </div>
      </Pop>
    </>
  )
}

export function Field({ label, children, className = "", hint }) {
  const id = useId()
  const kid = Children.only(children)
  return <div className={`ty-field ${className}`}><label htmlFor={kid.props.id ?? id} data-tip={hint}>{label}</label>{cloneElement(kid, { id: kid.props.id ?? id })}</div>
}
export const Input = ({ className = "", onChange, ...rest }) => <input className={`ty-input ${className}`} onChange={onChange && ((e) => onChange(e.target.value, e))} {...rest} />
export const Area = ({ className = "", onChange, ...rest }) => <textarea className={`ty-input ${className}`} onChange={onChange && ((e) => onChange(e.target.value, e))} {...rest} />
export function Find({ value, onChange, placeholder = tx("Ara", "Search"), style, ...rest }) {
  return <span className="ty-find" style={style}><Icon of={Search01Icon} size={16} /><input className="ty-input" type="search" value={value} placeholder={placeholder} aria-label={placeholder} onChange={(e) => onChange(e.target.value)} {...rest} /></span>
}

/** Durum: şekil + renk + sözcük. tone: good · warn · bad · light · off */
export const Tag = ({ tone, children, color, tip }) => <span className="ty-tag" data-tone={tone} data-tip={tip} style={color ? { "--tone": color } : undefined}><i aria-hidden="true" />{children}</span>
export function Chip({ on, onClick, children, icon, tip }) {
  const In = onClick ? "button" : "span"
  return <In type={onClick ? "button" : undefined} className="ty-chip" aria-pressed={onClick ? !!on : undefined} data-tip={tip} onClick={onClick}>{icon && <Icon of={icon} size={14} />}{children}</In>
}
let faceOf = () => null
/** Uygulamanın kişileri: addan yüz adresi dönen işlev. Bir kez verilir, bütün `Face`ler aynı yüzü gösterir. */
export const giveFaces = (fn) => { faceOf = fn }
/** Kişi: fotoğraf, yoksa kadrodaki yüzü; tanınmayan ada ışıklı taş üstünde baş harfler (renk addan, hep aynı) */
export function Face({ name, photo = faceOf(name), size = 28, tip = true, style }) {
  return <span className="ty-face" style={{ "--s": `${size / 16}rem`, "--hue": hash(name ?? "") % 360, ...style }} data-tip={tip === true ? name : tip || undefined} role="img" aria-label={name}>{photo ? <img src={photo} alt="" /> : initials(name)}</span>
}
export function Faces({ people, max = 4, size = 26 }) {
  const more = people.length - max
  return <span className="ty-faces">{people.slice(0, more === 1 ? max + 1 : max).map((p, i) => <Face key={p.id ?? p.name} name={p.name} photo={p.photo} size={size} style={{ zIndex: 9 - i, position: "relative" }} />)}{more > 1 && <span className="ty-face" style={{ "--s": `${size / 16}rem` }} data-tip={people.slice(max).map((p) => p.name).join(", ")}>+{more}</span>}</span>
}
export const Meter = ({ v, max = 1, tone, label }) => <span className="ty-meter" role="img" aria-label={label} style={tone ? { "--tone": tone } : undefined}><i style={{ width: `${clamp(v / (max || 1), 0, 1) * 100}%` }} /></span>
/** items: [{ id, label, color, line: true | "dash" }]; onToggle verilirse açılıp kapanır (off: gizli kimlikler) */
export function Legend({ items, off, onToggle }) {
  return <div className="ty-legend">{items.map((o) => { const In = onToggle ? "button" : "span"; return <In key={o.id ?? o.label} type={onToggle ? "button" : undefined} aria-pressed={onToggle ? !off?.includes(o.id) : undefined} onClick={onToggle && (() => onToggle(o.id))} style={{ "--tone": o.color }}><i data-line={o.line === true ? "" : o.line} />{o.label}</In> })}</div>
}

/**
 * "Neden?": rakama basınca nasıl oluştuğu. rows: [{ label, v, text, op: "+" | "−" | "×" | "=", tone, total }]
 * Çubuklar değerin büyüklüğüyle orantılı; `text` ekranda yazan biçim.
 */
export function Why({ rows, source, children, label = tx("Neden?", "Why?"), align }) {
  const [open, set] = useState(false)
  const ref = useRef(null)
  const top = Math.max(...rows.map((r) => Math.abs(r.v ?? 0)), 1e-9)
  return (
    <>
      <button ref={ref} type="button" className="ty-why" aria-haspopup="dialog" aria-expanded={open} data-tip={open ? undefined : label} onClick={() => set((v) => !v)}>{children}<span className="ty-sr"> · {label}</span></button>
      <Pop anchor={ref} open={open} onClose={() => set(false)} pad align={align} label={label}>
        <div className="ty-why-rows">
          {rows.map((r, i) => (
            <div key={i} data-total={r.total || undefined}>
              <span className="ty-3">{r.total ? "=" : (r.op ?? "")}</span><span className={r.total ? "ty-b" : "ty-2"}>{r.label}</span><b>{r.text}</b>
              {r.v != null && !r.total && <i style={{ "--w": `${(Math.abs(r.v) / top) * 100}%`, "--tone": r.tone }} />}
            </div>
          ))}
        </div>
        {source && <p className="ty-why-src">{source}</p>}
      </Pop>
    </>
  )
}
