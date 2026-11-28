import { HugeiconsIcon } from "@hugeicons/react"
import Mic01Icon from "@hugeicons/core-free-icons/Mic01Icon"
import { useLocale } from "@/hooks/useLocale"
import { requestVoiceNote } from "@/components/voicenote/voiceIntent"
import { useControlActions } from "../controlActions"
import { TileShell } from "./TileShell"
import { TileTip } from "./TileTip"

/**
 * Sesli not (canlı çevirinin eski yeri, tek hücre): Denetim Merkezi kapanır, sesli not penceresi
 * açılır — konuş ya da yaz, TYRO maddelere ayırsın, seçilenler To Do'ya.
 */
export function VoiceTile(shell) {
  const { t } = useLocale()
  const { close } = useControlActions()
  return (
    <TileShell id="tool:voice" {...shell}>
      <TileTip hint={t("control.voice.hint")}>
        <button
          type="button"
          className="cc-hit"
          aria-haspopup="dialog"
          onClick={() => {
            close()
            requestVoiceNote()
          }}
        >
          <span className="cc-ic">
            <HugeiconsIcon icon={Mic01Icon} strokeWidth={1.8} aria-hidden="true" />
          </span>
          <span className="cc-text">
            <span className="cc-label">{t("voiceNote.open")}</span>
          </span>
        </button>
      </TileTip>
    </TileShell>
  )
}
