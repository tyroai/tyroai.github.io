import { useEffect, useId, useMemo, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { floatApp } from "./lib/hooks.js"
import ArrowUpRight01Icon from "@hugeicons/core-free-icons/ArrowUpRight01Icon"
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon"
import Search01Icon from "@hugeicons/core-free-icons/Search01Icon"
import { TyroBrandWord } from "@tyro/brand/TyroBrand.jsx"
import { TYRO_ADMIN, adminLabel, openApps } from "@tyro/brand/tyroApps.js"
import { openTyroApp } from "@tyro/brand/tyroPassage.js"
import { Icon } from "./Icon.jsx"
import { Button, Chip } from "./controls.jsx"
import { Orb } from "./Orb.jsx"
import { useLight } from "./Light.jsx"
import { fold, tx } from "./lib/format.js"
import { keepTab, keyText, noKeys, useBack } from "./lib/keys.js"

/** Öteki tyro uygulamaları: adıyla ya da yaptığı işle bulunur, logosuyla yazılır, geçiş perdesiyle açılır. Yazmadan görünmez. */
const appsFor = (app) => [...openApps(app), TYRO_ADMIN].filter((a) => a.id !== app).map((a) => ({ id: `tyro-${a.id}`, group: tx("Uygulamalar", "Apps"), label: a.word ? `tyro ${a.word}` : "tyro", logo: a.word ?? "", hint: tx(a.hint, a.en), words: `${a === TYRO_ADMIN ? `${adminLabel()} yönetim yetki hata oturum` : a.word ?? "ana uygulama home"} ${a.hint} ${a.en} tyro uygulama app`, deep: true, run: () => openTyroApp(a.id) }))

/**
 * Sor: tek çubuk (⌘K). Gezinir, bulur, komut çalıştırır, soruyu cevaplar.
 * items: [{ id, group, label, hint, icon, mark, words, run }] ya da (sorgu) → dizi
 * answer(sorgu) → { visual, text (en çok 14 sözcük), light: [adımlar], actions: [{ label, run }] } | null
 * chips: ["En çok kim yoğun?", …] boşken ve sonuç yokken görünen kısa sorular
 * app: bulunulan uygulama; verilirse öteki tyro uygulamaları da aranır
 */
export function Ask({ app, open, onClose, items = [], answer, chips = [], placeholder = tx("Sor ya da ara", "Ask or search") }) {
  const [q, setQ] = useState("")
  const [at, setAt] = useState(0)
  const [ans, setAns] = useState(null)
  const [busy, setBusy] = useState(false)
  const input = useRef(null), list = useRef(null), box = useRef(null), uid = useId()
  const { light } = useLight()
  const apps = useMemo(() => (app ? appsFor(app) : []), [app])
  useBack(open, box)
  useEffect(() => { if (open) { setQ(""); setAns(null); setAt(0) } }, [open])
  useEffect(() => {
    if (!open || !answer) return undefined
    if (q.trim().length < 3) { setAns(null); setBusy(false); return undefined }
    setBusy(true)
    const id = setTimeout(() => { setAns(answer(q.trim(), fold(q.trim())) ?? null); setBusy(false) }, 320)
    return () => clearTimeout(id)
  }, [q, open, answer])
  const found = useMemo(() => {
    const all = [...(typeof items === "function" ? items(q) : items), ...apps]
    const ws = fold(q).split(/\s+/).filter(Boolean)
    if (!ws.length) return all.filter((x) => !x.deep).slice(0, 9)
    return all.map((x) => {
      const l = fold(x.label), t = `${l} ${fold(x.hint ?? "")} ${fold(x.words ?? "")} ${fold(x.group ?? "")}`
      if (!ws.every((w) => t.includes(w))) return null
      return { x, s: (l.startsWith(ws[0]) ? 3 : 0) + (ws.every((w) => l.includes(w)) ? 2 : 0) - l.length / 100 }
    }).filter(Boolean).sort((a, b) => b.s - a.s).slice(0, 24).map((o) => o.x)
  }, [q, items, apps])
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
    else if (e.key === "Enter" && e.target === input.current) { e.preventDefault(); if (ans?.light && at === 0) show(); else if (flat[at]) run(flat[at]) }
    else if (e.key === "Escape") { e.preventDefault(); onClose() }
    else keepTab(e, box.current)
  }
  const row = (list) => list.length > 0 && <div className="ty-ask-chips">{list.map((c) => <Chip key={c} onClick={() => { setQ(c); input.current?.focus() }}>{c}</Chip>)}</div>
  const none = q && !flat.length && !ans && !busy, opt = (n) => `${uid}${n}`
  let k = -1
  return createPortal(
    <div className="ty-float" data-ty-app={floatApp()}>
      <div className="ty-ask-back" onPointerDown={onClose} />
      <div ref={box} className="ty-ask" role="dialog" aria-modal="true" aria-label={tx("Sor", "Ask")} onKeyDown={key}>
        <div className="ty-ask-line">
          {/* Bulamayınca küre çubuktan ortaya iner ve uyur: ekranda yine tek küre vardır */}
          {none ? <Icon of={Search01Icon} size={20} className="ty-ask-lens" /> : <Orb size={32} mood={busy ? "think" : ans ? "happy" : "idle"} follow={!busy} />}
          <input ref={input} autoFocus role="combobox" aria-expanded={flat.length > 0} aria-controls={opt("list")} aria-activedescendant={flat.length ? opt(at) : undefined} aria-autocomplete="list" autoComplete="off" value={q} placeholder={placeholder} aria-label={placeholder} onChange={(e) => setQ(e.target.value)} spellCheck={false} />
          {noKeys ? <Button kind="ghost" icon={Cancel01Icon} aria-label={tx("Kapat", "Close")} onClick={onClose} /> : <kbd className="ty-kbd">Esc</kbd>}
        </div>
        {!q && row(chips)}
        <div ref={list} className="ty-ask-list">
          <div aria-live="polite">{ans && (
            <div className="ty-ask-answer">
              {ans.visual}{ans.text && <p>{ans.text}</p>}
              {(ans.light || ans.actions) && <div className="ty-row">{ans.light && <Button kind="light" size="sm" onClick={show}>{tx("Göster", "Show me")}</Button>}{ans.actions?.map((a) => <Button key={a.label} size="sm" onClick={() => { onClose(); a.run() }}>{a.label}</Button>)}</div>}
            </div>
          )}</div>
          <div id={opt("list")} role="listbox" aria-label={tx("Sonuçlar", "Results")}>
            {groups.map(([g, xs]) => <div key={g} role="group" aria-label={g || undefined}>{g && <span className="ty-ask-group" aria-hidden="true">{g}</span>}{xs.map((x) => { k++; const n = k; return (
              <button key={x.id ?? x.label} id={opt(n)} type="button" role="option" aria-selected={n === at} tabIndex={-1} className="ty-opt" data-on={n === at || undefined} onPointerMove={() => at !== n && setAt(n)} onClick={() => run(x)}>
                {x.icon && <Icon of={x.icon} />}{x.mark}{x.logo === undefined ? <span>{x.label}</span> : <span className="ty-ask-app"><TyroBrandWord product={x.logo || undefined} height={14} fixed={false} /></span>}{keyText(x.hint) && <small>{keyText(x.hint)}</small>}{n === at && <Icon of={ArrowUpRight01Icon} size={15} />}
              </button>) })}</div>)}
          </div>
          {none && <div className="ty-ask-none" role="status"><Orb size={52} mood="sleep" shadow /><p>{tx("Bulamadım", "Nothing found")}</p>{row(chips.slice(0, 3))}</div>}
        </div>
      </div>
    </div>, document.body)
}
