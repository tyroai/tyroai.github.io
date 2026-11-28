import { useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { useLocale } from "@/hooks/useLocale"
import { cn } from "@/lib/utils"
import { PersonPicker } from "./PersonPicker"
import { RING } from "./primitives"

/** Dataverse'in tekillik reddi: 412 ya da gövdede "duplicate" (alternate key). */
function isDuplicate(err) {
  const msg = String(err?.message ?? "")
  return /^Dataverse 412:/.test(msg) || /duplicate|0x80040237/i.test(msg)
}

/**
 * Yetki tablosuna yeni kişi. Kişi elle yazılmaz, aranır (`PersonPicker`: tanıdıklar + şirket
 * dizini); listede olmayan için tam adres yazılabilir. Kişi her şey kapalı başlar ve ekranlarını
 * yönetici ayrıntı panelinden seçer — eklenir eklenmez o panel açılır.
 */
export function AddPersonDialog({ open, onOpenChange, onAdd, existing }) {
  const { t } = useLocale()
  const [person, setPerson] = useState(null)
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)

  const close = (next) => {
    if (busy) return
    if (!next) {
      setPerson(null)
      setError("")
    }
    onOpenChange(next)
  }

  async function submit(e) {
    e.preventDefault()
    if (!person) return
    setBusy(true)
    setError("")
    try {
      await onAdd(person.address)
      setPerson(null)
      onOpenChange(false)
    } catch (err) {
      setError(isDuplicate(err) ? t("security.add.duplicate") : `${t("security.add.failed")} ${String(err?.message ?? "").slice(0, 200)}`)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent size="md">
        <form onSubmit={submit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>{t("security.add.title")}</DialogTitle>
            <DialogDescription>{t("security.add.body")}</DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <PersonPicker
              value={person}
              onChange={(p) => {
                setPerson(p)
                setError("")
              }}
              existing={existing}
              disabled={busy}
              invalid={Boolean(error)}
            />
            {error && <p className="text-[0.75rem] text-pl-neg">{error}</p>}
          </div>
          <DialogFooter>
            <button
              type="button"
              disabled={busy}
              onClick={() => close(false)}
              className={cn("inline-flex h-9 items-center rounded-full bg-foreground/[0.06] px-4 text-[0.8125rem] font-medium transition-colors hover:bg-foreground/[0.1] disabled:opacity-40 [@media(pointer:coarse)]:h-11", RING)}
            >
              {t("security.edit.cancel")}
            </button>
            <button
              type="submit"
              disabled={busy || !person}
              className={cn("inline-flex h-9 items-center rounded-full bg-foreground px-4 text-[0.8125rem] font-semibold text-background transition-opacity hover:opacity-90 disabled:opacity-40 [@media(pointer:coarse)]:h-11", RING)}
            >
              {busy ? t("security.edit.saving") : t("security.add.submit")}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
