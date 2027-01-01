import { useEffect, useRef } from "react"
import { ActionButton } from "@/components/common/ActionButton"
import { useSlow } from "@/components/onenote/useSlow"
import { useLocale } from "@/hooks/useLocale"

export function SlowHint() {
  const { t } = useLocale()
  const slow = useSlow()
  if (!slow) return null
  return (
    <p role="status" className="px-1 pt-3 text-center text-[0.75rem] text-muted-foreground">
      {t("onenote.slow")}
    </p>
  )
}

export function OneNoteMore({ hasMore, loading, error, count, auto, onMore }) {
  const { t } = useLocale()
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    if (!auto || !hasMore || loading || error || !el || typeof IntersectionObserver === "undefined")
      return undefined
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) onMore()
      },
      { rootMargin: "240px" },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [auto, hasMore, loading, error, count, onMore])
  return (
    <div
      ref={ref}
      className="flex flex-col items-center gap-2 px-1 py-4 text-[0.75rem] text-muted-foreground"
    >
      {loading ? (
        <p role="status">{t("onenote.more.loading")}</p>
      ) : error ? (
        <>
          <p role="status">{t("onenote.more.error")}</p>
          <ActionButton tone="soft" size="inline" onClick={onMore}>
            {t("onenote.retry")}
          </ActionButton>
        </>
      ) : (
        <ActionButton tone="soft" size="inline" onClick={onMore}>
          {t("onenote.more")}
        </ActionButton>
      )}
    </div>
  )
}
