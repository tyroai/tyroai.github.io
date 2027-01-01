import { useEffect, useSyncExternalStore } from "react"
import { tx } from "./lib/format.js"

let list = []
const subs = new Set()
const tell = () => subs.forEach((f) => f())
const drop = (id) => { list = list.filter((t) => t.id !== id); tell() }
let n = 0
/** Kısa bildirim; `undo` verilirse "Geri al" düğmesi. toast("Devredildi", { undo: store.undo }) */
export function toast(text, { undo, action, tone, ms = undo ? 7000 : 3600 } = {}) {
  const id = ++n
  list = [...list.slice(-2), { id, text, undo, action, tone, ms }]
  tell()
  return id
}
function One({ t }) {
  useEffect(() => { const id = setTimeout(() => drop(t.id), t.ms); return () => clearTimeout(id) }, [t])
  return (
    <div className="ty-toast" role="status" data-tone={t.tone}>
      <span>{t.text}</span>
      {t.action && <button type="button" onClick={() => { t.action.run(); drop(t.id) }}>{t.action.label}</button>}
      {t.undo && <button type="button" onClick={() => { t.undo(); drop(t.id) }}>{tx("Geri al", "Undo")}</button>}
    </div>
  )
}
let full = false
export function Toasts() {
  useEffect(() => {
    const say = () => { if (!full) toast(tx("Tarayıcı deposu dolu, son değişiklik kaydedilemedi", "Browser storage is full, the last change was not saved"), { tone: "bad" }); full = true }
    addEventListener("tyro:depo-dolu", say)
    return () => removeEventListener("tyro:depo-dolu", say)
  }, [])
  const items = useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f) }, () => list)
  return <div className="ty-toasts" aria-live="polite">{items.map((t) => <One key={t.id} t={t} />)}</div>
}
