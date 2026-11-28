import { useEffect, useRef, useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import Mic01Icon from "@hugeicons/core-free-icons/Mic01Icon"
import StopIcon from "@hugeicons/core-free-icons/StopIcon"
import { useLocale } from "@/hooks/useLocale"

const MIC_ERRORS = {
  mic: "voiceNote.err.mic",
  noMic: "voiceNote.err.noMic",
  lang: "voiceNote.err.lang",
}

/** Kayıt süresi (mm:ss): yalnız bu küçük parça saniyede bir çizilir. */
function Elapsed({ running }) {
  const [sec, setSec] = useState(0)
  // Süre yeniden başlayınca kaldığı yerden sayar.
  const acc = useRef(0)
  useEffect(() => {
    if (!running) return
    const from = Date.now() - acc.current * 1000
    const id = setInterval(() => {
      acc.current = Math.floor((Date.now() - from) / 1000)
      setSec(acc.current)
    }, 500)
    return () => clearInterval(id)
  }, [running])
  return (
    <span className="num">
      {Math.floor(sec / 60)}:{String(sec % 60).padStart(2, "0")}
    </span>
  )
}

/**
 * Not alanı: büyük kayıt düğmesi (basınca dinler, yeniden basınca durur), konuşmayı izleyen dalga,
 * süre ve yazı alanı. Konuşulan yazıya akar; kişi aynı alana yazabilir ya da düzeltebilir — "isteyen
 * yazar, isteyen konuşur". Süren söz alanın altında soluk gösterilir.
 */
export function NoteCapture({ flow, idBase }) {
  const { t } = useLocale()
  const { voice, text, setText } = flow
  const on = voice.listening
  return (
    <div className="vn-capture">
      {voice.supported && (
        <div className="vn-rec" data-on={on ? "" : undefined}>
          <button
            type="button"
            className="vn-rec-btn"
            aria-pressed={on}
            aria-label={t(on ? "voiceNote.stop" : "voiceNote.record")}
            onClick={on ? voice.stop : voice.start}
          >
            <HugeiconsIcon icon={on ? StopIcon : Mic01Icon} strokeWidth={2} aria-hidden="true" />
          </button>
          <span className="vn-wave" aria-hidden="true" data-pulse={voice.pulse % 2}>
            {[0, 1, 2, 3, 4, 5, 6].map((i) => (
              <i key={i} />
            ))}
          </span>
          <span className="vn-rec-state" aria-live="polite">
            {on ? (
              <>
                {t("voiceNote.listening")} · <Elapsed running={on} />
              </>
            ) : (
              t(text ? "voiceNote.continue" : "voiceNote.tapToTalk")
            )}
          </span>
        </div>
      )}
      {voice.error && (
        <p className="vn-alert" role="alert">
          {t(MIC_ERRORS[voice.error] ?? "voiceNote.err.mic")}
        </p>
      )}
      <label htmlFor={`${idBase}-text`} className="sr-only">
        {t("voiceNote.textLabel")}
      </label>
      <textarea
        id={`${idBase}-text`}
        className="vn-text no-ios-zoom"
        value={text}
        maxLength={6000}
        rows={5}
        onChange={(e) => setText(e.target.value)}
        placeholder={t(voice.supported ? "voiceNote.placeholder" : "voiceNote.placeholderType")}
        autoCapitalize="sentences"
        enterKeyHint="enter"
        data-private=""
      />
      {on && voice.interim && (
        <p className="vn-interim" data-private="">
          {voice.interim}
        </p>
      )}
      {!voice.supported && <p className="vn-hint">{t("voiceNote.noSpeech")}</p>}
    </div>
  )
}
