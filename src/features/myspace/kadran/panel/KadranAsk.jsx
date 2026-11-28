import { HugeiconsIcon } from "@hugeicons/react"
import ArrowUp02Icon from "@hugeicons/core-free-icons/ArrowUp02Icon"
import Mic01Icon from "@hugeicons/core-free-icons/Mic01Icon"
import StopIcon from "@hugeicons/core-free-icons/StopIcon"
import { useLocale } from "@/hooks/useLocale"
import "./ask.css"

/**
 * TYRO'ya sor — Kadran'ın tek sohbet girişi, sade kapsül: solda mikrofon, yazı alanı ve siyah cam
 * gönder. Motor Anasayfa'nın sohbet çubuğuyla ortak (`useKadranAsk`): soru asistana park edilir,
 * pano komutları panoyu değiştirir. Mikrofona basınca sesle yazdırma başlar (dinlerken kırmızı),
 * söz yazı alanına akar; yeniden basınca ya da gönderince durur. Tarayıcı desteklemiyorsa
 * mikrofon çizilmez (ürün sahibi: küre yerine mikrofon). Kadranın küresine basılı tutmak da dinletir.
 */
export function KadranAsk({ ask }) {
  const { t } = useLocale()
  const { prompt, setPrompt, send, voice, input } = ask
  const listening = voice.listening
  const shown =
    listening && voice.interim ? `${prompt}${prompt ? " " : ""}${voice.interim}` : prompt
  const empty = !prompt.trim()
  return (
    <form
      className="kd-ask"
      data-tour="ask"
      data-listening={listening ? "" : undefined}
      onSubmit={(e) => {
        if (listening) voice.stop()
        send(e)
      }}
      autoComplete="off"
    >
      {voice.usable && (
        <button
          type="button"
          className="kd-ask-mic kd-press"
          aria-pressed={listening}
          aria-label={t(listening ? "chat.mic.stop" : "chat.mic.start")}
          title={t(listening ? "chat.mic.stop" : "chat.mic.start")}
          onClick={voice.toggle}
        >
          <HugeiconsIcon icon={Mic01Icon} strokeWidth={2} aria-hidden="true" />
        </button>
      )}
      <input
        ref={input}
        className="kd-ask-in"
        value={shown}
        readOnly={listening}
        onChange={(e) => setPrompt(e.target.value)}
        placeholder={t(listening ? "chat.mic.listeningPlaceholder" : "kadran.ask")}
        aria-label={t("kadran.ask")}
        enterKeyHint="send"
      />
      {listening ? (
        <button
          type="button"
          className="kd-send kd-press"
          aria-label={t("kadran.stop")}
          onClick={voice.stop}
        >
          <HugeiconsIcon icon={StopIcon} strokeWidth={2.2} aria-hidden="true" />
        </button>
      ) : (
        <button
          type="submit"
          className="kd-send kd-press"
          aria-label={t("kadran.send")}
          disabled={empty}
        >
          <HugeiconsIcon icon={ArrowUp02Icon} strokeWidth={2.2} aria-hidden="true" />
        </button>
      )}
    </form>
  )
}
