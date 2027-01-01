import { useCallback, useEffect, useRef } from "react"
import { bumpUnread, clearUnread, getUnreadCount, requestOpenChat } from "@/lib/chatBus"
import { notify } from "@/lib/notify"
import { interruptsMuted } from "@/lib/quietMode"
import {
  closeActiveNotification,
  getPermission,
  showNotification,
} from "@/lib/notify/browserNotify"
import { clearTitleBadge, setTitleBadge } from "@/features/chat/lib/notify/titleBadge"
import { useLocale } from "@/hooks/useLocale"


const BODY_CHARS = 140
const TOAST_MS = 12_000

function snippet(text, max = BODY_CHARS) {
  const flat = String(text || "")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/[#>*_`|]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
  if (flat.length <= max) return flat
  return `${flat.slice(0, max - 1).trimEnd()}…`
}

export function useAnswerNotification(chatVisible, enabled = true) {
  const { t } = useLocale()

  const pendingRef = useRef(null)
  const chatVisibleRef = useRef(chatVisible)
  const enabledRef = useRef(enabled)
  const queuedToastRef = useRef(null)
  const releaseLockRef = useRef(null)

  useEffect(() => {
    enabledRef.current = enabled
  }, [enabled])

  const showToast = useCallback(
    (title, body, failed) => {
      if (interruptsMuted()) return
      const opts = {
        description: body,
        duration: TOAST_MS,
        action: {
          label: t("chat.notify.view", "Görüntüle"),
          onClick: () => requestOpenChat(),
        },
      }
      if (failed) notify.error(title, opts)
      else notify.success(title, opts)
    },
    [t],
  )

  useEffect(() => {
    chatVisibleRef.current = chatVisible
    if (!chatVisible) return
    clearUnread()
    clearTitleBadge()
    closeActiveNotification()
    queuedToastRef.current = null
  }, [chatVisible])

  useEffect(() => {
    function onReturn() {
      if (document.visibilityState !== "visible" || !document.hasFocus()) return
      clearTitleBadge()
      closeActiveNotification()
      const queued = queuedToastRef.current
      queuedToastRef.current = null
      if (queued && !chatVisibleRef.current) {
        showToast(queued.title, queued.body, queued.failed)
      }
    }
    window.addEventListener("focus", onReturn)
    document.addEventListener("visibilitychange", onReturn)
    return () => {
      window.removeEventListener("focus", onReturn)
      document.removeEventListener("visibilitychange", onReturn)
    }
  }, [showToast])

  const releaseLock = useCallback(() => {
    releaseLockRef.current?.()
    releaseLockRef.current = null
  }, [])

  const acquireLock = useCallback(() => {
    if (releaseLockRef.current) return
    if (typeof navigator === "undefined" || !navigator.locks?.request) return
    let release = () => {}
    const held = new Promise((resolve) => {
      release = resolve
    })
    releaseLockRef.current = release
    navigator.locks
      .request("tyro-chat-pending-answer", () => held)
      .catch(() => {
      })
  }, [])

  useEffect(() => () => releaseLock(), [releaseLock])

  const armTurn = useCallback(
    (question) => {
      pendingRef.current = { question: String(question || "") }
      acquireLock()
    },
    [acquireLock],
  )

  const cancelTurn = useCallback(() => {
    pendingRef.current = null
    releaseLock()
  }, [releaseLock])

  const resolveTurn = useCallback(
    ({ answer, failed } = {}) => {
      const meta = pendingRef.current
      pendingRef.current = null
      releaseLock()
      if (!meta) return

      const onTab = document.visibilityState === "visible" && document.hasFocus()
      if (onTab && chatVisibleRef.current) return

      const title = failed
        ? t("chat.notify.failTitle", "Yanıt alınamadı")
        : t("chat.notify.readyTitle", "Yanıtınız hazır")
      const body = failed
        ? t("chat.notify.failBody", "Soru yanıtlanamadı. Sohbeti açıp tekrar deneyin.")
        : snippet(answer) || meta.question

      bumpUnread()

      if (onTab) {
        showToast(title, body, failed)
        return
      }

      if (enabledRef.current && getPermission() === "granted") {
        void showNotification({
          title,
          body,
          tag: "tyro-chat-answer",
          actions: [
            { action: "reply", title: t("chat.notify.action.reply", "Yanıtla") },
            { action: "dismiss", title: t("chat.notify.action.dismiss", "Kapat") },
          ],
          onClick: () => requestOpenChat(),
        })
      }
      setTitleBadge(getUnreadCount(), t("chat.notify.titleBadge", "Yanıt hazır"))
      queuedToastRef.current = { title, body, failed }
    },
    [releaseLock, showToast, t],
  )

  return { armTurn, resolveTurn, cancelTurn }
}
