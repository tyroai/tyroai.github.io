import { useRef, useState } from "react"
import { useIsAppAdmin } from "@/hooks/useAuthorizations"
import { endDelegate } from "@/lib/delegateService"
import { leaveServiceFor } from "@/lib/leaveServicePolicy"
import { msalInstance } from "@/lib/msal"

/**
 * Atamayı kapatma ("Sonlandır"). Yalnız görevli kullanılan kişide (kapatma görevlinin işi; temsilci
 * atama da onlarda ERP'ye yazıyor) ve yalnız kişinin verdiği, yürürlükteki ya da başlayacak atamada.
 * `ask(item)` onayı açar; `confirm()` görevliye yazar, kapanan atama ERP yeniden okunana dek
 * burada "Kapatıldı" sayılır (`closed`) ve sayfa tazelenir (`onChanged`).
 */
export function useEndDelegation(onChanged) {
  const isAppAdmin = useIsAppAdmin()
  const account = msalInstance.getActiveAccount() ?? msalInstance.getAllAccounts()[0]
  const allowed = leaveServiceFor(account?.username, isAppAdmin)
  const [target, setTarget] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  // Belirsiz cevap (görevli kaydı yeniden okudu, hâlâ açık): ayrı söz — "birazdan yenile".
  const [unsure, setUnsure] = useState(false)
  const [closed, setClosed] = useState(() => new Set())
  // Onayı açan düğme: kapanınca odak ona döner (satır kapanırsa düşer, sayfa odağı korur).
  const opener = useRef(null)

  const canEnd = (d) =>
    allowed && d.direction === "out" && (d.status === "active" || d.status === "upcoming")
  const ask = (d) => {
    opener.current = document.activeElement
    setError(null)
    setUnsure(false)
    setTarget(d)
  }
  const cancel = () => !busy && setTarget(null)
  const confirm = async () => {
    if (!target || busy) return
    setBusy(true)
    setError(null)
    setUnsure(false)
    try {
      await endDelegate(target.id)
      setClosed((s) => new Set(s).add(target.id))
      setTarget(null)
      onChanged?.()
    } catch (e) {
      setError(e?.code || e?.message || "error")
      setUnsure(e?.kind === "unknown")
    } finally {
      setBusy(false)
    }
  }
  const restoreFocus = () => {
    const el = opener.current
    if (el?.isConnected) el.focus()
  }
  return { canEnd, ask, cancel, confirm, restoreFocus, target, busy, error, unsure, closed }
}
