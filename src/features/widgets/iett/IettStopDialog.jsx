import { lazy, Suspense, useEffect, useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import Location01Icon from "@hugeicons/core-free-icons/Location01Icon"
import { ActionButton } from "@/components/common/ActionButton"
import { BottomSheet } from "@/components/common/BottomSheet"
import { SearchField } from "@/components/common/SearchField"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { useIsMobile } from "@/hooks/use-mobile"
import { useLocale } from "@/hooks/useLocale"
import { splitStopName } from "@/lib/iett/iettLive"
import {
  addStop,
  linesOf,
  removeStop,
  searchIett,
  setStopLine,
  stopInfo,
} from "@/lib/iett/iettStore"

const IettMap = lazy(() => import("./IettMap"))

/**
 * Durak ekleme ve düzenleme — geniş pencere (telefonda alt çekmece): solda arama, okunur durak
 * adları (ad · ilçe · yön), hat seçimi ve isteğe bağlı kısa ad; sağda (telefonda üstte) seçilen
 * durak haritada. İstekler yalnız tıklamayla: arama Gönder'de; hatlar ve konum durak seçilince
 * (düzenlerken pencere açılınca bir kez — açan da bir tıklama).
 */
export function IettStopDialog({ open, onOpenChange, editing, session }) {
  const phone = useIsMobile()
  // Her açılış yeni bir içerik (anahtar `session`): durum ilk değerlerinden başlar.
  return (
    <DialogBody
      key={session}
      open={open}
      onOpenChange={onOpenChange}
      editing={editing}
      phone={phone}
    />
  )
}

function DialogBody({ open, onOpenChange, editing, phone }) {
  const { t } = useLocale()
  const [q, setQ] = useState("")
  const [found, setFound] = useState({ status: "idle", stops: [] })
  const [picked, setPicked] = useState(() =>
    editing
      ? {
          code: editing.code,
          raw: editing.name,
          lat: editing.lat ?? null,
          lon: editing.lon ?? null,
        }
      : null,
  )
  const [lines, setLines] = useState({ status: editing ? "busy" : "idle", list: [] })
  const [line, setLine] = useState(editing?.line ?? null)
  const [label, setLabel] = useState(editing?.label ?? "")

  const load = (code) => {
    linesOf(code).then(
      (r) => setLines({ status: "ready", list: (r.lines ?? []).map((x) => x.line) }),
      () => setLines({ status: "error", list: [] }),
    )
    stopInfo(code).then(
      (r) =>
        r.stop &&
        setPicked((p) => (p?.code === code ? { ...p, lat: r.stop.lat, lon: r.stop.lon } : p)),
      () => {},
    )
  }
  const pick = (stop) => {
    setPicked({ code: stop.code, raw: stop.name, lat: null, lon: null })
    setLines({ status: "busy", list: [] })
    load(stop.code)
  }

  // Düzenleme "Düzenle"ye basınca açılır: o tıklamanın devamında hatlar bir kez (içerik başına).
  useEffect(() => {
    if (editing) load(editing.code)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const submit = (e) => {
    e?.preventDefault()
    const query = q.trim()
    if (query.length < 2 || found.status === "busy") return
    setFound({ status: "busy", stops: [] })
    searchIett(query).then(
      (r) => setFound({ status: "ready", stops: r.stops ?? [] }),
      () => setFound({ status: "error", stops: [] }),
    )
  }
  const save = () => {
    if (!picked) return
    const name = label.trim().slice(0, 16) || null
    if (editing) setStopLine(editing.code, line, name)
    else {
      const parts = splitStopName(picked.raw)
      addStop({
        code: picked.code,
        name: picked.raw,
        line,
        label: name,
        towards: parts.towards || null,
        ...(picked.lat != null ? { lat: picked.lat, lon: picked.lon } : {}),
      })
    }
    onOpenChange(false)
  }
  const title = t(editing ? "tools.iett.editTitle" : "tools.iett.addTitle")

  const form = (
    <div className="ie-dlg-form">
      {!editing && (
        <form className="ie-dlg-search" onSubmit={submit}>
          <SearchField
            value={q}
            onChange={setQ}
            label={t("tools.iett.searchLabel")}
            placeholder={t("tools.iett.searchPlaceholder")}
            busy={found.status === "busy"}
            className="min-w-0 flex-1"
            inputProps={{ autoFocus: !phone, maxLength: 40 }}
          />
          <ActionButton type="submit" tone="soft" size="toolbar" disabled={q.trim().length < 2}>
            {t("tools.iett.search")}
          </ActionButton>
        </form>
      )}
      {found.status === "error" && <p className="ie-msg">{t("tools.iett.errorOther")}</p>}
      {found.status === "ready" && !found.stops.length && (
        <p className="ie-msg">{t("tools.iett.noResult")}</p>
      )}
      {(found.stops.length > 0 || editing) && (
        <ul className="ie-results">
          {(editing ? [{ code: editing.code, name: editing.name }] : found.stops).map((s) => {
            const p = splitStopName(s.name)
            return (
              <li key={s.code}>
                <button
                  type="button"
                  aria-pressed={picked?.code === s.code}
                  onClick={() => !editing && pick(s)}
                >
                  <span className="ie-pin" aria-hidden="true">
                    <HugeiconsIcon icon={Location01Icon} strokeWidth={1.9} />
                  </span>
                  <span className="ie-res-name">
                    <b>{p.name}</b>
                    <small>
                      {[p.district, t("tools.iett.stopCode", { code: s.code })]
                        .filter(Boolean)
                        .join(" · ")}
                    </small>
                  </span>
                  {p.towards && (
                    <span className="ie-dir">{t("tools.iett.towards", { place: p.towards })}</span>
                  )}
                </button>
              </li>
            )
          })}
        </ul>
      )}
      {picked && (
        <>
          <p className="ie-sec">{t("tools.iett.lineLabel")}</p>
          {lines.status === "busy" && <p className="ie-msg">{t("tools.iett.loadingLines")}</p>}
          <div role="radiogroup" aria-label={t("tools.iett.lineLabel")} className="ie-lines">
            {[null, ...lines.list].map((code) => (
              <button
                key={code ?? "all"}
                type="button"
                role="radio"
                aria-checked={line === code}
                onClick={() => setLine(code)}
              >
                {code ?? t("tools.iett.allLines")}
              </button>
            ))}
          </div>
          {!line && <p className="ie-hint">{t("tools.iett.pickForLive")}</p>}
          <label className="ie-label">
            <span>{t("tools.iett.labelLabel")}</span>
            <input
              value={label}
              maxLength={16}
              placeholder={t("tools.iett.labelPlaceholder")}
              onChange={(e) => setLabel(e.target.value)}
            />
          </label>
        </>
      )}
    </div>
  )
  const actions = (
    <div className="ie-dlg-acts">
      {editing && (
        <ActionButton
          tone="soft"
          size="toolbar"
          className="me-auto text-danger-ink"
          onClick={() => {
            removeStop(editing.code)
            onOpenChange(false)
          }}
        >
          {t("tools.iett.remove")}
        </ActionButton>
      )}
      <ActionButton tone="soft" size="toolbar" onClick={() => onOpenChange(false)}>
        {t("tools.iett.cancel")}
      </ActionButton>
      <ActionButton tone="prominent" size="toolbar" disabled={!picked} onClick={save}>
        {t("tools.iett.save")}
      </ActionButton>
    </div>
  )
  const preview = (
    <div className="ie-dlg-map">
      {picked?.lat != null && (
        <Suspense fallback={null}>
          <IettMap
            className="ie-dlg-mapbox"
            stop={{ lat: picked.lat, lon: picked.lon }}
            label={splitStopName(picked.raw).name}
          />
        </Suspense>
      )}
    </div>
  )

  if (phone)
    return (
      <BottomSheet
        open={open}
        onOpenChange={onOpenChange}
        title={title}
        closeOnBack
        footer={actions}
      >
        <div className="ie-dlg ie-dlg--sheet">
          {picked?.lat != null && preview}
          {form}
        </div>
      </BottomSheet>
    )
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="ie-dlg-shell w-[min(46rem,calc(100vw-2rem))] max-w-none p-0 sm:max-w-none">
        <div className="ie-dlg">
          <div className="ie-dlg-left">
            <DialogTitle className="ie-dlg-title">{title}</DialogTitle>
            <DialogDescription className="ie-dlg-sub">{t("tools.iett.addHint")}</DialogDescription>
            {form}
            {actions}
          </div>
          {preview}
        </div>
      </DialogContent>
    </Dialog>
  )
}
