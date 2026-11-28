import { useEffect, useMemo, useRef } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import ArrowDataTransferHorizontalIcon from "@hugeicons/core-free-icons/ArrowDataTransferHorizontalIcon"
import Copy01Icon from "@hugeicons/core-free-icons/Copy01Icon"
import Delete02Icon from "@hugeicons/core-free-icons/Delete02Icon"
import Mic01Icon from "@hugeicons/core-free-icons/Mic01Icon"
import StopIcon from "@hugeicons/core-free-icons/StopIcon"
import VolumeHighIcon from "@hugeicons/core-free-icons/VolumeHighIcon"
import { ActionButton } from "@/components/common/ActionButton"
import { useLocale } from "@/hooks/useLocale"
import { notify } from "@/lib/notify"
import { languageName } from "@/lib/onDeviceTranslate"
import { LIVE_LANGS } from "./liveSpeech"
import "./liveTranslate.css"

function LangSelect({ value, onChange, label, locale }) {
  return (
    <label className="lt-lang">
      <span className="sr-only">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {LIVE_LANGS.map((c) => (
          <option key={c} value={c}>
            {languageName(c, locale)}
          </option>
        ))}
      </select>
    </label>
  )
}

/**
 * CANLI ÇEVİRİ paneli (header'daki düğmeden): konuştukça söylenen yazıya dökülür ve seçilen dile
 * çevrilir — altyazı gibi akar (çeviri büyük, söylenen küçük ve gri; süren cümle canlı). Motor ve
 * tercih penceredeymiş (`LiveTranslateCenter`): panel kapansa da dinleme sürer. Desteklemeyen
 * tarayıcıda ne yapılacağı açıkça söylenir.
 */
export function LivePanel({ live, pref, setPref, mobile = false }) {
  const { t, locale } = useLocale()
  const list = useRef(null)
  const stick = useRef(true)

  // Altyazı en alta yapışık akar; kişi yukarı kaydırdıysa yerinde kalır.
  useEffect(() => {
    const el = list.current
    if (el && stick.current) el.scrollTop = el.scrollHeight
  }, [live.segments, live.interim, live.interimTr])

  const set = (patch) => setPref((p) => ({ ...p, ...patch }))
  const swap = () => set({ source: pref.target, target: pref.source })
  const copy = async () => {
    const text = live.segments.map((s) => (s.tr ? `${s.text}\n${s.tr}` : s.text)).join("\n\n")
    try {
      await navigator.clipboard.writeText(text)
      notify.success(t("tools.live.copied"))
    } catch {
      notify.error(t("tools.live.copyFailed"))
    }
  }

  const status = useMemo(() => {
    if (!live.supported) return t("tools.live.unsupported")
    if (live.error) return t(`tools.live.error.${live.error}`)
    if (live.reconnecting) return t("tools.live.reconnecting")
    if (live.progress != null)
      return t("tools.live.downloading", { pc: Math.round(live.progress * 100) })
    if (live.canTranslate === false) return t("tools.live.noTranslate")
    return null
  }, [live.supported, live.error, live.reconnecting, live.progress, live.canTranslate, t])

  const empty = !live.segments.length && !live.interim

  return (
    <div className="lt" data-mobile={mobile ? "" : undefined}>
      <div className="lt-head">
        {/* Telefonda başlık çekmecenin kendisinde. */}
        {!mobile && <h2 className="lt-title">{t("tools.live.title")}</h2>}
        <div className="lt-langs">
          <LangSelect
            value={pref.source}
            onChange={(v) =>
              set({ source: v, target: v === pref.target ? pref.source : pref.target })
            }
            label={t("tools.live.from")}
            locale={locale}
          />
          <button
            type="button"
            className="lt-swap"
            aria-label={t("tools.live.swap")}
            title={t("tools.live.swap")}
            onClick={swap}
          >
            <HugeiconsIcon
              icon={ArrowDataTransferHorizontalIcon}
              strokeWidth={1.8}
              aria-hidden="true"
            />
          </button>
          <LangSelect
            value={pref.target}
            onChange={(v) =>
              set({ target: v, source: v === pref.source ? pref.target : pref.source })
            }
            label={t("tools.live.to")}
            locale={locale}
          />
        </div>
      </div>

      <div
        ref={list}
        className="lt-list"
        role="log"
        aria-live="polite"
        aria-label={t("tools.live.title")}
        onScroll={(e) => {
          const el = e.currentTarget
          stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 24
        }}
      >
        {empty ? (
          <p className="lt-empty">
            {live.listening ? t("tools.live.speakNow") : t("tools.live.empty")}
          </p>
        ) : (
          live.segments.map((s) => (
            <div key={s.id} className="lt-seg">
              {s.tr && (
                <p className="lt-tr" lang={pref.target}>
                  {s.tr}
                </p>
              )}
              <p className="lt-src" lang={pref.source}>
                {s.text}
              </p>
            </div>
          ))
        )}
        {live.interim && (
          <div className="lt-seg" data-interim="">
            {live.interimTr && (
              <p className="lt-tr" lang={pref.target}>
                {live.interimTr}
              </p>
            )}
            <p className="lt-src" lang={pref.source}>
              {live.interim}
            </p>
          </div>
        )}
      </div>

      {status && (
        <p className="lt-status" role="status">
          {status}
        </p>
      )}

      <div className="lt-foot">
        <ActionButton
          tone="prominent"
          className="lt-mic"
          data-on={live.listening ? "" : undefined}
          disabled={!live.supported}
          onClick={live.listening ? live.stop : live.start}
        >
          <HugeiconsIcon
            icon={live.listening ? StopIcon : Mic01Icon}
            strokeWidth={2}
            aria-hidden="true"
          />
          {t(live.listening ? "tools.live.stop" : "tools.live.start")}
        </ActionButton>
        <button
          type="button"
          className="lt-icon"
          aria-pressed={pref.speak}
          aria-label={t("tools.live.speak")}
          title={t("tools.live.speak")}
          onClick={() => set({ speak: !pref.speak })}
        >
          <HugeiconsIcon icon={VolumeHighIcon} strokeWidth={1.8} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="lt-icon"
          aria-label={t("tools.live.copy")}
          title={t("tools.live.copy")}
          disabled={!live.segments.length}
          onClick={copy}
        >
          <HugeiconsIcon icon={Copy01Icon} strokeWidth={1.8} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="lt-icon"
          aria-label={t("tools.live.clear")}
          title={t("tools.live.clear")}
          disabled={empty}
          onClick={live.clear}
        >
          <HugeiconsIcon icon={Delete02Icon} strokeWidth={1.8} aria-hidden="true" />
        </button>
      </div>
      <p className="lt-note">{t("tools.live.privacy")}</p>
    </div>
  )
}
