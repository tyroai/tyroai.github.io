import { useId, useState } from "react"
import { toast } from "sonner"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Segmented, RING } from "@/components/security/primitives"
import { changeProblems, deleteDefinition, saveDefinition } from "@/freight/lib/definitions/definitionsWrite"
import { useLocale } from "@/hooks/useLocale"
import { cn } from "@/lib/utils"
import { FIELDS, missingRequired, normalize } from "./definitionForms"

const CONTROL =
  "no-ios-zoom h-10 w-full rounded-lg border border-border bg-background px-3 text-[0.8125rem] outline-none transition focus-visible:border-brand/40 focus-visible:ring-2 focus-visible:ring-brand/25 [@media(pointer:coarse)]:h-11"

/** Dataverse'in yetki reddi (403) ayrı söylenir: "kaydedilemedi" değil, "yetkin yok". */
function errorText(err, t) {
  const msg = String(err?.message ?? "")
  if (/403|Forbidden|0x80040220|privilege/i.test(msg)) return t("defs.edit.forbidden")
  return `${t("defs.edit.failed")} ${msg.slice(0, 240)}`
}

function Field({ field, item, defs, onChange }) {
  const { t } = useLocale()
  const id = useId()
  const value = item[field.key]
  const label = t(field.labelKey)
  const optionLabel = (o) => (field.optionLabelKey ? t(`${field.optionLabelKey}.${o}`) : o)
  let control
  if (field.type === "toggle") {
    control = (
      <Segmented
        label={label}
        value={value ? "yes" : "no"}
        onChange={(v) => onChange(v === "yes")}
        options={[
          { value: "yes", label: t("defs.f.yes") },
          { value: "no", label: t("defs.f.no") },
        ]}
      />
    )
  } else if (field.type === "select") {
    const options = field.options(defs)
    control = (
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className={cn(CONTROL, "pe-8")}>
        {(field.optional || !value) && <option value="">{field.optional ? t("defs.f.none") : t("defs.f.choose")}</option>}
        {options.map((o) => (
          <option key={o} value={o}>
            {optionLabel(o)}
          </option>
        ))}
      </select>
    )
  } else {
    const listId = field.type === "suggest" ? `${id}-list` : undefined
    control = (
      <>
        <input
          id={id}
          type={field.type === "date" ? "date" : "text"}
          value={value}
          list={listId}
          autoComplete="off"
          spellCheck={false}
          onChange={(e) => onChange(e.target.value)}
          className={cn(CONTROL, field.mono && "font-mono")}
        />
        {listId && (
          <datalist id={listId}>
            {field.options(defs).map((o) => (
              <option key={o} value={o} />
            ))}
          </datalist>
        )}
      </>
    )
  }
  return (
    <div className="space-y-1.5">
      <label htmlFor={field.type === "toggle" ? undefined : id} className="block text-[0.75rem] font-medium text-foreground/80">
        {label}
      </label>
      {control}
      {field.hintKey && <p className="text-[0.6875rem] leading-snug text-muted-foreground">{t(field.hintKey)}</p>}
    </div>
  )
}

/**
 * Tanım satırını ekleyen / düzenleyen / silen pencere. Kayıttan ÖNCE değişiklik uygulanmış tanımlar
 * denetlenir (`changeProblems`); sorun varsa düğme kapalı ve sebep pencerede yazılı. Silme iki adım:
 * "Sil" → "Silmeyi onayla" (geri alınamaz, rakamı değiştirir). Her açılışta `key` ile yeniden kurulur:
 * durum (alanlar, hata, onay) bir önceki satırdan taşınmaz.
 */
export function DefinitionEditor({ kind, initial, defs, onClose }) {
  const { t } = useLocale()
  const open = !!initial
  const [item, setItem] = useState(initial)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [confirmDelete, setConfirmDelete] = useState(false)

  if (!item) return null
  const isNew = !item.id
  const next = normalize(kind, item)
  const missing = missingRequired(kind, next)
  const problems = missing ? [] : changeProblems(kind, item.id, next)
  const canSave = !busy && !missing && problems.length === 0

  const close = (v) => {
    if (!v && !busy) onClose()
  }

  async function run(action, doneKey) {
    setBusy(true)
    setError("")
    try {
      await action()
      toast.success(t(doneKey), { description: t("defs.edit.refreshHint") })
      onClose()
    } catch (err) {
      setError(errorText(err, t))
    } finally {
      setBusy(false)
    }
  }

  const submit = (e) => {
    e.preventDefault()
    if (canSave) run(() => saveDefinition(kind, next), "defs.edit.saved")
  }

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent size="md">
        <form onSubmit={submit} className="space-y-5">
          <DialogHeader>
            <DialogTitle>{t(isNew ? `defs.new.${kind}` : `defs.edit.${kind}`)}</DialogTitle>
            <DialogDescription>{t("defs.edit.body")}</DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {FIELDS[kind]
              .filter((f) => !f.when || f.when(item))
              .map((f) => (
                <Field key={f.key} field={f} item={item} defs={defs} onChange={(v) => setItem((x) => ({ ...x, [f.key]: v }))} />
              ))}
          </div>

          {problems.length > 0 && (
            <div className="rounded-xl bg-warning/[0.14] px-3 py-2.5 text-[0.75rem] leading-relaxed text-warning">
              <p className="font-semibold">{t("defs.edit.blocked")}</p>
              <ul className="mt-1 space-y-0.5 font-mono text-[0.6875rem]">
                {problems.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            </div>
          )}
          {error && <p className="text-[0.75rem] text-pl-neg">{error}</p>}

          <DialogFooter className="flex-row items-center justify-between gap-2">
            {!isNew ? (
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  confirmDelete
                    ? run(() => deleteDefinition(kind, item.id), "defs.edit.deleted")
                    : setConfirmDelete(true)
                }
                className={cn(
                  "inline-flex h-9 items-center rounded-lg px-3 text-[0.8125rem] font-semibold transition disabled:opacity-50",
                  confirmDelete ? "bg-pl-neg text-white hover:opacity-90" : "text-pl-neg hover:bg-foreground/[0.05]",
                  RING,
                )}
              >
                {confirmDelete ? t("defs.edit.confirmDelete") : t("defs.edit.delete")}
              </button>
            ) : (
              <span />
            )}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => close(false)}
                disabled={busy}
                className={cn("inline-flex h-9 items-center rounded-lg px-3 text-[0.8125rem] font-medium text-foreground/80 hover:bg-foreground/[0.05]", RING)}
              >
                {t("defs.edit.cancel")}
              </button>
              <button
                type="submit"
                disabled={!canSave}
                className={cn(
                  "inline-flex h-9 items-center rounded-lg bg-foreground px-4 text-[0.8125rem] font-semibold text-background transition hover:opacity-90 disabled:opacity-40",
                  RING,
                )}
              >
                {busy ? t("defs.edit.saving") : t("defs.edit.save")}
              </button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
