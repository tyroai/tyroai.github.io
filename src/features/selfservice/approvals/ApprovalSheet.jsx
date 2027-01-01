import { useState } from "react"
import MoreHorizontalIcon from "@hugeicons/core-free-icons/MoreHorizontalIcon"
import { HugeiconsIcon } from "@hugeicons/react"
import { BottomSheet } from "@/components/common/BottomSheet"
import { RecordBar, RecordButton } from "@/components/record-window/RecordBar"
import { RecordFrame, RecordPaper } from "@/components/record-window/RecordFrame"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useIsMobile } from "@/hooks/use-mobile"
import { useLocale } from "@/hooks/useLocale"
import { useReturnFocus } from "@/hooks/useReturnFocus"
import { cn } from "@/lib/utils"
import { ApprovalDetail } from "./ApprovalDetail"
import { ACTION_ICON, primaryOf, secondaryOf } from "./kindLook"
import { useApprovalHistory } from "./useApprovalHistory"

const SECONDARY = ["RequestChange", "Delegate"]

/**
 * Pencerenin eylemleri (Self Servis şeridinin sırası): "⋯" (değişiklik iste · yönlendir), Reddet,
 * TEK birincil (Onayla; dönen görevde Yeniden gönder). Yalnız ERP'nin o adımda açtığı işlemler.
 */
function Actions({ item, working, onAction, foot = false }) {
  const { t } = useLocale()
  const primary = primaryOf(item)
  const second = secondaryOf(item)
  const more = SECONDARY.filter((a) => item.actions.includes(a))
  const wide = foot ? "flex-1 justify-center" : undefined
  return (
    <>
      {more.length > 0 && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <RecordButton
              icon={MoreHorizontalIcon}
              variant="icon"
              aria-label={t("approvals.action.more")}
              title={t("approvals.action.more")}
              disabled={working}
            />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-52">
            {more.map((a) => (
              <DropdownMenuItem
                key={a}
                onSelect={() => onAction(a)}
                className="pointer-coarse:min-h-11"
              >
                <HugeiconsIcon icon={ACTION_ICON[a]} aria-hidden="true" strokeWidth={1.8} />
                {t(`approvals.action.${a}`)}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
      {item.actions.includes(second) && (
        <RecordButton
          icon={ACTION_ICON[second]}
          onClick={() => onAction(second)}
          disabled={working}
          className={cn("ap-reject", wide)}
        >
          {t(`approvals.action.${second}`)}
        </RecordButton>
      )}
      {item.actions.includes(primary) && (
        <RecordButton
          icon={ACTION_ICON[primary]}
          variant="primary"
          onClick={() => onAction(primary)}
          disabled={working}
          aria-busy={working || undefined}
          className={wide}
        >
          {t(working ? "approvals.row.working" : `approvals.action.${primary}`)}
        </RecordButton>
      )}
    </>
  )
}

/**
 * Görevin penceresi — Self Servis / Ticket kayıt penceresiyle aynı: masaüstünde ortada pencere (üst
 * şerit: tür, eylemler, kapat), telefonda alttan çekmece (eylemler alt şeritte). Kapanınca odak
 * açan satıra döner. İşi başka bir onaycı kapattıysa eylemler çizilmez, pencere kapanınca liste
 * yenilenir (`onStale`). Kapanış hareketi oynasın diye son görev kapanırken de çizilir.
 */
export function ApprovalSheet({ item, working, onOpenChange: onOpen, onAction, onStale }) {
  const { t } = useLocale()
  const mobile = useIsMobile()
  const back = useReturnFocus()
  const [kept, setKept] = useState(item)
  if (item && item !== kept) setKept(item)
  const shown = item ?? kept
  const open = Boolean(item)
  const history = useApprovalHistory(shown?.correlationId)
  const onOpenChange = (next) => {
    onOpen(next)
    if (!next && history.closed) onStale?.()
  }
  const kind = shown ? t(`approvals.kindLong.${shown.kind}`) : ""
  if (mobile)
    return (
      <BottomSheet
        open={open}
        onOpenChange={onOpenChange}
        title={kind}
        description={shown ? `${shown.originator.name} · ${shown.document}` : undefined}
        className="max-h-[92dvh] data-[side=bottom]:h-[92dvh]"
        footer={
          shown &&
          !history.closed && (
            <div className="rw-foot">
              <Actions item={shown} working={working} onAction={onAction} foot />
            </div>
          )
        }
      >
        {shown && (
          <RecordPaper className="rw-sheet--flat">
            <ApprovalDetail item={shown} history={history} />
          </RecordPaper>
        )}
      </BottomSheet>
    )
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        onOpenAutoFocus={back.onOpenAutoFocus}
        onCloseAutoFocus={back.onCloseAutoFocus}
        className="ap-window flex max-h-[88dvh] w-[calc(100vw-2rem)] max-w-none flex-col gap-0 overflow-hidden p-0 sm:max-h-[88dvh] sm:pb-0"
      >
        <DialogTitle className="sr-only">
          {shown ? `${shown.originator.name} · ${shown.document}` : ""}
        </DialogTitle>
        <DialogDescription className="sr-only">{kind}</DialogDescription>
        {shown && (
          <RecordFrame
            bar={
              <RecordBar
                title={kind}
                onClose={() => onOpenChange(false)}
                closeLabel={t("approvals.detail.close")}
              >
                {!history.closed && <Actions item={shown} working={working} onAction={onAction} />}
              </RecordBar>
            }
          >
            <ApprovalDetail item={shown} history={history} />
          </RecordFrame>
        )}
      </DialogContent>
    </Dialog>
  )
}
