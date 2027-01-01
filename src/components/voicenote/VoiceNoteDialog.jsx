import { useId, useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import AiMagicIcon from "@hugeicons/core-free-icons/AiMagicIcon"
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon"
import Mic01Icon from "@hugeicons/core-free-icons/Mic01Icon"
import StickyNote02Icon from "@hugeicons/core-free-icons/StickyNote02Icon"
import Tick02Icon from "@hugeicons/core-free-icons/Tick02Icon"
import { BrandOrb } from "@/components/brand/BrandOrb"
import { BottomSheet } from "@/components/common/BottomSheet"
import { ActionButton } from "@/components/common/ActionButton"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog"
import { useIsMobile } from "@/hooks/use-mobile"
import { useLocale } from "@/hooks/useLocale"
import { NoteCapture } from "./NoteCapture"
import { NoteReview } from "./NoteReview"
import { useVoiceNote } from "./useVoiceNote"
import "@/lib/i18n/voiceNote"
import "./voiceNote.css"

/** TYRO notu okurken: küre ve iskelet satırlar (içerik zıplamasın). */
function Reading() {
  const { t } = useLocale()
  return (
    <div className="vn-reading" role="status">
      <span className="vn-reading-head">
        <span aria-hidden="true" inert>
          <BrandOrb surface="dashboard" state="thinking" mascotState="thinking" size={18} reading />
        </span>
        {t("voiceNote.reading")}
      </span>
      {[0, 1, 2].map((i) => (
        <span key={i} className="vn-skel ms-skeleton" />
      ))}
    </div>
  )
}

/** Alt şerit: aşamaya göre ikincil ve tek ana eylem. */
function Foot({ flow, onClose }) {
  const { t } = useLocale()
  if (flow.phase === "reading") return null
  if (flow.phase === "review")
    return (
      <div className="vn-foot">
        <ActionButton onClick={flow.back}>{t("voiceNote.back")}</ActionButton>
        {/* Görevin yanında ikinci yol: maddeleri yapışkan nota yaz (OneNote › TYRO Notlar). */}
        <ActionButton
          onClick={flow.addSticky}
          disabled={Boolean(flow.sticky)}
          aria-busy={flow.sticky === "busy" || undefined}
        >
          <HugeiconsIcon
            icon={flow.sticky === "done" ? Tick02Icon : StickyNote02Icon}
            strokeWidth={2}
            aria-hidden="true"
          />
          {t(flow.sticky === "done" ? "voiceNote.stickyDone" : "voiceNote.sticky")}
        </ActionButton>
        {flow.items.length > 0 && (
          <ActionButton
            tone="prominent"
            onClick={flow.add}
            disabled={!flow.count || flow.busy}
            aria-busy={flow.busy || undefined}
          >
            {t("voiceNote.addN", { n: flow.count })}
          </ActionButton>
        )}
      </div>
    )
  return (
    <div className="vn-foot">
      <ActionButton onClick={onClose}>{t("todo.cancel")}</ActionButton>
      <ActionButton tone="prominent" onClick={flow.read} disabled={!flow.text.trim()}>
        <HugeiconsIcon icon={AiMagicIcon} strokeWidth={2} aria-hidden="true" />
        {t("voiceNote.split")}
      </ActionButton>
    </div>
  )
}

function Body({ flow, idBase }) {
  const { t } = useLocale()
  if (flow.phase === "reading") return <Reading />
  if (flow.phase === "review") return <NoteReview flow={flow} />
  return (
    <>
      <NoteCapture flow={flow} idBase={idBase} />
      {flow.failed && (
        <div className="vn-alert" role="alert">
          <span>{t(flow.failed === "denied" ? "voiceNote.denied" : "voiceNote.failed")}</span>
          <span className="vn-alert-acts">
            {flow.failed !== "denied" && (
              <button type="button" className="vn-link" onClick={flow.read}>
                {t("voiceNote.retry")}
              </button>
            )}
            <button type="button" className="vn-link" onClick={flow.asWhole}>
              {t("voiceNote.asWhole")}
            </button>
          </span>
        </div>
      )}
    </>
  )
}

function Panel({ board, open, onClose, mobile }) {
  const { t } = useLocale()
  const idBase = useId()
  const flow = useVoiceNote({ board, onDone: onClose })
  const title = t("voiceNote.title")
  const desc = t("voiceNote.desc")
  // Yazılmış not varken dışarı tıklama pencereyi kapatmaz (not kaybolmasın).
  const guard = (e) => flow.text.trim() && e.preventDefault()
  if (mobile)
    return (
      <BottomSheet
        open={open}
        onOpenChange={(o) => !o && onClose()}
        title={title}
        description={desc}
        onPointerDownOutside={guard}
        footer={<Foot flow={flow} onClose={onClose} />}
      >
        <div className="vn-body">
          <Body flow={flow} idBase={idBase} />
        </div>
      </BottomSheet>
    )
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        showCloseButton={false}
        className="vn-dlg"
        onPointerDownOutside={guard}
        onEscapeKeyDown={(e) => e.stopPropagation()}
        onOpenAutoFocus={(e) => {
          e.preventDefault()
          document.getElementById(`${idBase}-text`)?.focus()
        }}
      >
        <header className="vn-head">
          <span className="vn-head-ic" aria-hidden="true">
            <HugeiconsIcon icon={Mic01Icon} strokeWidth={2} />
          </span>
          <div className="vn-head-t">
            <DialogTitle className="vn-head-title">{title}</DialogTitle>
            <DialogDescription className="vn-head-desc">{desc}</DialogDescription>
          </div>
          <DialogClose className="vn-x" aria-label={t("sheet.close")}>
            <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} aria-hidden="true" />
          </DialogClose>
        </header>
        <div className="vn-body">
          <Body flow={flow} idBase={idBase} />
        </div>
        <Foot flow={flow} onClose={onClose} />
      </DialogContent>
    </Dialog>
  )
}

/**
 * Sesli not → To Do: konuş ya da yaz, TYRO (Note Reader ajanı) maddelere ayırır, kişi seçip ekler.
 * Masaüstünde ortada pencere, telefonda alttan çekmece. `open` her açılışta taze not (`seq`);
 * kapanış animasyonu süresince son içerik çizilir. `board`: `useTodoBoard`.
 */
export function VoiceNoteDialog({ open, board, onClose }) {
  const mobile = useIsMobile()
  const [seq, setSeq] = useState(0)
  const [was, setWas] = useState(open)
  if (open !== was) {
    setWas(open)
    if (open) setSeq((s) => s + 1)
  }
  return <Panel key={seq} board={board} open={open} onClose={onClose} mobile={mobile} />
}
