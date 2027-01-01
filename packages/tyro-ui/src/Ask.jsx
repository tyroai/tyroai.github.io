import { useEffect, useMemo, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { floatApp } from "./lib/hooks.js"
import ArrowUpRight01Icon from "@hugeicons/core-free-icons/ArrowUpRight01Icon"
import { Icon } from "./Icon.jsx"
import { Button, Chip } from "./controls.jsx"
import { Orb } from "./Orb.jsx"
import { useLight } from "./Light.jsx"
import { fold, tx } from "./lib/format.js"

/**
 * Sor: tek çubuk (⌘K). Gezinir, bulur, komut çalıştırır, soruyu cevaplar.
 * items: [{ id, group, label, hint, icon, mark, words, run }] ya da (sorgu) → dizi
 * answer(sorgu) → { visual, text (en çok 14 sözcük), light: [adımlar], actions: [{ label, run }] } | null
 * chips: ["En çok kim yoğun?", …] boşken görünen kısa sorular
 */
export function Ask({ open, onClose, items = [], answer, chips = [], placeholder = tx("Sor ya da ara", "Ask or search") }) {
  const [q, setQ] = useState("")
  const [at, setAt] = useState(0)
  const [ans, setAns] = useState(null)
  const [busy, setBusy] = useState(false)
  const input = useRef(null), list = useRef(null)
  const { light } = useLight()
  useEffect(() => { if (open) { setQ(""); setAns(null); setAt(0) } }, [open])
  useEffect(() => {
    if (!open || !answer) return undefined
    if (q.trim().length < 3) { setAns(null); setBusy(false); return undefined }
    setBusy(true)
    const id = setTimeout(() => { setAns(answer(q.trim(), fold(q.trim())) ?? null); setBusy(false) }, 320)
    return () => clearTimeout(id)
  }, [q, open, answer])
  const found = useMemo(() => {
    const all = typeof items === "function" ? items(q) : items
    const ws = fold(q).split(/\s+/).filter(Boolean)
    if (!ws.length) return all.filter((x) => !x.deep).slice(0, 9)
    return all.map((x) => {
      const l = fold(x.label), t = `${l} ${fold(x.hint ?? "")} ${fold(x.words ?? "")} ${fold(x.group ?? "")}`
      if (!ws.every((w) => t.includes(w))) return null
      return { x, s: (l.startsWith(ws[0]) ? 3 : 0) + (ws.every((w) => l.includes(w)) ? 2 : 0) - l.length / 100 }
    }).filter(Boolean).sort((a, b) => b.s - a.s).slice(0, 24).map((o) => o.x)
  }, [q, items])
  const groups = useMemo(() => { const m = new Map(); found.forEach((x) => { const g = x.group ?? ""; m.has(g) ? m.get(g).push(x) : m.set(g, [x]) }); return [...m] }, [found])
  const flat = groups.flatMap(([, xs]) => xs)
  useEffect(() => setAt(0), [q])
  useEffect(() => { list.current?.querySelector("[data-on]")?.scrollIntoView({ block: "nearest" }) }, [at])
  if (!open) return null
  const run = (x) => { onClose(); x.run?.() }
  const show = () => { onClose(); setTimeout(() => light(ans.light), 60) }
  const key = (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setAt((i) => Math.min(flat.length - 1, i + 1)) }
    else if (e.key === "ArrowUp") { e.preventDefault(); setAt((i) => Math.max(0, i - 1)) }
    else if (e.key === "Enter") { e.preventDefault(); if (ans?.light && at === 0) show(); else if (flat[at]) run(flat[at]) }
    else if (e.key === "Escape") { e.preventDefault(); onClose() }
  }
  let k = -1
  return createPortal(
    <div className="ty-float" data-ty-app={floatApp()}>
      <div className="ty-ask-back" onPointerDown={onClose} />
      <div className="ty-ask" role="dialog" aria-modal="true" aria-label={tx("Sor", "Ask")} onKeyDown={key}>
        <div className="ty-ask-line">
          <Orb size={32} mood={busy ? "think" : ans ? "happy" : "idle"} follow={!busy} />
          <input ref={input} autoFocus value={q} placeholder={placeholder} aria-label={placeholder} onChange={(e) => setQ(e.target.value)} spellCheck={false} />
          <kbd className="ty-kbd">Esc</kbd>
        </div>
        {!q && chips.length > 0 && <div className="ty-ask-chips">{chips.map((c) => <Chip key={c} onClick={() => { setQ(c); input.current?.focus() }}>{c}</Chip>)}</div>}
        <div ref={list} className="ty-ask-list">
          {ans && (
            <div className="ty-ask-answer" aria-live="polite">
              {ans.visual}{ans.text && <p>{ans.text}</p>}
              {(ans.light || ans.actions) && <div className="ty-row">{ans.light && <Button kind="light" size="sm" onClick={show}>{tx("Göster", "Show me")}</Button>}{ans.actions?.map((a) => <Button key={a.label} size="sm" onClick={() => { onClose(); a.run() }}>{a.label}</Button>)}</div>}
            </div>
          )}
          {groups.map(([g, xs]) => [g && <span key={g}>{g}</span>, ...xs.map((x) => { k++; const n = k; return (
            <button key={x.id ?? x.label} type="button" className="ty-opt" data-on={n === at || undefined} onPointerMove={() => at !== n && setAt(n)} onClick={() => run(x)}>
              {x.icon && <Icon of={x.icon} />}{x.mark}<span>{x.label}</span>{x.hint && <small>{x.hint}</small>}{n === at && <Icon of={ArrowUpRight01Icon} size={15} />}
            </button>) })])}
          {q && !flat.length && !ans && !busy && <p className="ty-3" style={{ padding: "0.75rem 0.625rem 1rem" }}>{tx("Sonuç yok", "No results")}</p>}
        </div>
      </div>
    </div>, document.body)
}
