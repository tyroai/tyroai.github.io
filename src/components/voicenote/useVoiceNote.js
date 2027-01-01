import { useCallback, useEffect, useRef, useState } from "react"
import { useMsal } from "@azure/msal-react"
import { useLocale } from "@/hooks/useLocale"
import { useVoiceCapture } from "@/hooks/useVoiceCapture"
import { showResultToast } from "@/lib/refreshToast"
import { NOTE_MAX, taskNote, wholeNoteItem } from "@/lib/noteReader"
import { isAgentAccessDenied } from "@/lib/agentAccess"
import { readNote, warmNoteReader } from "@/lib/noteReaderAgent"
import { addStickyNote } from "@/lib/sticky/stickyStore"
import { stickyText } from "./stickyText"

/**
 * Sesli notun akışı: yaz ya da konuş (`capture`) → TYRO maddelere ayırır (`reading`) → kişi
 * seçer ve düzeltir (`review`) → To Do'ya (`board.addTask`, iyimser; varsayılan liste).
 * Okuma yalnız düğmeyle (her okuma bir Copilot mesajı). Okunamazsa not kaybolmaz: tek görev
 * olarak eklenebilir ya da yeniden denenir. Hiçbir görev onaysız eklenmez.
 */
export function useVoiceNote({ board, onDone }) {
  const { t, locale } = useLocale()
  const [text, setText] = useState("")
  const [phase, setPhase] = useState("capture")
  const [items, setItems] = useState([])
  const [picked, setPicked] = useState(() => new Set())
  const [notes, setNotes] = useState("")
  const [failed, setFailed] = useState(false)
  const [busy, setBusy] = useState(false)
  // Yapışkan nota: yok · "busy" · "done" (düğme ✓ olur; görev eklemek yine açık).
  const [sticky, setSticky] = useState(null)
  const { instance, accounts } = useMsal()
  const textRef = useRef(text)
  useEffect(() => {
    textRef.current = text
  }, [text])
  useEffect(() => warmNoteReader(), [])

  const onFinal = useCallback((part) => {
    const prev = textRef.current
    const sep = !prev || /\s$/.test(prev) ? "" : " "
    const next = `${prev}${sep}${part}`.slice(0, NOTE_MAX)
    textRef.current = next
    setText(next)
  }, [])
  const voice = useVoiceCapture({ lang: locale, onFinal })

  const show = (list, why = "") => {
    setItems(list)
    setPicked(new Set(list.map((x) => x.id)))
    setNotes(why)
    setPhase("review")
  }

  async function read() {
    const note = textRef.current.trim()
    if (!note) return
    if (voice.listening) voice.stop()
    setFailed(false)
    setPhase("reading")
    try {
      const got = await readNote(note, { today: new Date(), lang: locale })
      if (got) return show(got.items, got.notes)
      setFailed(true)
    } catch (err) {
      // Ajan bu kişiye kapalıysa "yeniden dene" boşuna: ekran nedenini söyler.
      setFailed(isAgentAccessDenied(err) ? "denied" : true)
    }
    setPhase("capture")
  }

  const asWhole = () => show([wholeNoteItem(textRef.current)])
  const back = () => setPhase("capture")
  const toggle = (id) =>
    setPicked((s) => {
      const n = new Set(s)
      if (n.has(id)) n.delete(id)
      else n.add(id)
      return n
    })
  const edit = (id, patch) => setItems((l) => l.map((x) => (x.id === id ? { ...x, ...patch } : x)))

  async function add() {
    const chosen = items.filter((x) => picked.has(x.id) && x.title.trim())
    if (!chosen.length || !board?.addTask) return
    setBusy(true)
    const note = textRef.current
    const runs = chosen.map((x) =>
      board.addTask({
        title: x.title.trim(),
        dueKey: x.due || null,
        note: taskNote(x, note, t("voiceNote.task.from")),
      }),
    )
    const done = await Promise.all(runs.map((r) => r?.promise?.catch(() => null) ?? null))
    const ok = done.filter(Boolean).length
    setBusy(false)
    // Reddedilen görevi pano kendisi geri alıp bildirir; burada yalnız eklenenler sayılır.
    if (ok) showResultToast({ title: t("voiceNote.added", { n: ok }) })
    // Pano hazır değilse (`addTask` null) hiçbir şey gitmedi: sessiz kalınmaz.
    else if (runs.every((r) => !r))
      showResultToast({ state: "error", title: t("voiceNote.addFail") })
    if (ok === chosen.length) onDone?.()
  }

  // Seçili maddeler (yoksa notun kendisi) tek yapışkan not olarak OneNote'taki TYRO Notlar'a.
  async function addSticky() {
    if (sticky) return
    setSticky("busy")
    const chosen = items.filter((x) => picked.has(x.id) && x.title.trim())
    const body = stickyText(chosen, textRef.current, t, locale)
    const res = await addStickyNote({ instance, account: accounts[0] }, body)
    setSticky(res.ok ? "done" : null)
    showResultToast(
      res.ok
        ? { title: t("voiceNote.stickyAdded") }
        : { state: "error", title: t("voiceNote.stickyFail") },
    )
  }

  return {
    sticky,
    addSticky,
    text,
    setText,
    phase,
    items,
    picked,
    notes,
    failed,
    busy,
    voice,
    read,
    asWhole,
    back,
    toggle,
    edit,
    add,
    count: items.filter((x) => picked.has(x.id) && x.title.trim()).length,
  }
}
