import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { HugeiconsIcon } from "@hugeicons/react"
import AiChat02Icon from "@hugeicons/core-free-icons/AiChat02Icon"
import PlusSignCircleIcon from "@hugeicons/core-free-icons/PlusSignCircleIcon"
import { SidebarMenuButton } from "@/components/ui/sidebar"
import { useLocale } from "@/hooks/useLocale"
import { CHAT_INTENT } from "@/lib/chatIntent"

// Durum değişimi (yeni ↔ devam): simge ve yazı hafif bulanıklıkla birbirine dönüşür, sıçramaz.
const SWAP = { duration: 0.22, ease: [0.23, 1, 0.32, 1] }
const IN = { opacity: 1, scale: 1, filter: "blur(0px)" }
const OUT = { opacity: 0, scale: 0.7, filter: "blur(3px)" }

/**
 * Kenar çubuğunun ana eylemi — sıvı cam kapsül (`styles/new-chat.css`). Sohbette seni bekleyen bir
 * şey varsa (`waiting`: okunmamış cevap, hazır gün özeti) "Sohbete devam et": konuşma balonu, buzlu
 * cam rozette sayı, sohbeti sıfırlamadan açar; yoksa "Yeni sohbet" (artı). Dar rayda rozet köşede
 * nokta olur.
 */
export function NewChatButton({ waiting, onClick }) {
  const { t } = useLocale()
  const reduce = useReducedMotion()
  const on = waiting > 0
  const label = t(on ? "nav.continueChat" : "nav.quickAction")
  const swap = (key, children, className) =>
    reduce ? (
      <span className={className}>{children}</span>
    ) : (
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          key={key}
          className={className}
          initial={OUT}
          animate={IN}
          exit={OUT}
          transition={SWAP}
        >
          {children}
        </motion.span>
      </AnimatePresence>
    )
  return (
    <SidebarMenuButton
      type="button"
      {...CHAT_INTENT}
      onClick={() => onClick?.(on ? { navigateOnly: true } : undefined)}
      data-tour="nav-new-chat"
      data-waiting={on ? "" : undefined}
      tooltip={label}
      className="nc-glass relative cursor-pointer"
    >
      {swap(
        on ? "c" : "n",
        <HugeiconsIcon icon={on ? AiChat02Icon : PlusSignCircleIcon} />,
        "grid",
      )}
      {swap(
        on ? "c-l" : "n-l",
        label,
        "nc-label min-w-0 flex-1 truncate group-data-[collapsible=icon]:hidden",
      )}
      {on && (
        <>
          <span className="nc-badge">{waiting > 9 ? "9+" : waiting}</span>
          <span aria-hidden="true" className="nc-dot" />
        </>
      )}
    </SidebarMenuButton>
  )
}
