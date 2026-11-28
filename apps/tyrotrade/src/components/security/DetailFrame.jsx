import { useEffect, useMemo, useRef } from "react"
import { PageDockPortal } from "@/components/layout/PageDock"
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"
import { useLocale } from "@/hooks/useLocale"
import { DetailFrameContext } from "./detailContext"
import { VIEW_ICON } from "./rows"
import { SecurityDetail } from "./SecurityDetail"

/**
 * Ayrıntının çerçevesi (tyro'nun kullanıcı bölmesi): geniş pencerede kabuğun kenar panelinde,
 * sohbet paneli gibi — modal değil, liste tıklanabilir kalır ve kenar tek panel taşır (sohbet
 * açılınca kapanır). Daha dar pencerede ve telefonda sağdan açılan çekmece. Esc kapatır.
 * `key` kaydı değiştirince ayrıntıyı yeniden kurar: kaydırma başa döner.
 */
export function DetailFrame({ audit, view, row, mode, onClose, onNavigate }) {
  const { t } = useLocale()
  const paneRef = useRef(null)
  const ctx = useMemo(
    () => ({
      onClose,
      inSheet: mode === "sheet",
      avatar: row ? { text: row.initials, tone: row.tone, icon: VIEW_ICON[view] } : null,
    }),
    [onClose, mode, row, view],
  )
  // Bölme açılınca odak içine: Tab elli satırı dolaşmadan ayrıntıya varır.
  useEffect(() => {
    if (mode === "dock" && row?.id) paneRef.current?.focus({ preventScroll: true })
  }, [mode, row?.id])

  // Bölme açıkken Esc kapatır — arama kutusunda Esc metni temizler, açık bir kutu varsa o kapanır.
  useEffect(() => {
    if (mode !== "dock" || !row) return undefined
    const onKey = (e) => {
      if (e.key !== "Escape" || e.defaultPrevented) return
      if (e.target instanceof Element && e.target.closest("input, textarea")) return
      if (document.querySelector("[role=dialog], [data-radix-popper-content-wrapper]")) return
      e.stopPropagation()
      onClose()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [mode, row, onClose])

  const body = row ? (
    <SecurityDetail key={`${view}:${row.id}`} audit={audit} view={view} row={row} onNavigate={onNavigate} />
  ) : null

  if (mode === "dock") {
    return (
      <PageDockPortal open={Boolean(row)} onClose={onClose} label={t("security.detail.panel")}>
        <DetailFrameContext.Provider value={ctx}>
          <div ref={paneRef} tabIndex={-1} className="@container/detail flex h-full min-h-0 flex-col outline-none">
            {body}
          </div>
        </DetailFrameContext.Provider>
      </PageDockPortal>
    )
  }

  return (
    <Sheet open={Boolean(row)} onOpenChange={(o) => !o && onClose()}>
      <SheetContent
        side="right"
        showCloseButton={false}
        className="@container/detail w-full gap-0 bg-background p-0 text-sm sm:max-w-[30rem]"
      >
        <SheetTitle className="sr-only">{t("security.detail.panel")}</SheetTitle>
        <SheetDescription className="sr-only">{row?.title ?? ""}</SheetDescription>
        <DetailFrameContext.Provider value={ctx}>{body}</DetailFrameContext.Provider>
      </SheetContent>
    </Sheet>
  )
}
