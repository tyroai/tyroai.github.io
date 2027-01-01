import { useEffect, useMemo, useState } from "react"
import { useLocale } from "@/hooks/useLocale"
import { useMailBody } from "@/hooks/useMailBody"
import { useMailImages } from "@/hooks/useMailImages"
import { STATUS } from "@/lib/graph"
import { readerFrameDoc } from "@/lib/mailFrame"
import { inlineCidImages, sealUnloadableImages, stripNetworkHints, unifyBold } from "@/lib/mailHtml"

const HOLD_MAX = 5000
const CID = /\bcid:/i

export function useMailReader(id, enabled, images = enabled, { hold = false } = {}) {
  const { t } = useLocale()
  const body = useMailBody(id, enabled)
  const inline = useMailImages(id, enabled && images, "body")

  const bodyHtml = body?.html ?? null
  const html = useMemo(() => {
    if (!bodyHtml) return null
    const { html: sealedHtml, sealed } = sealUnloadableImages(
      stripNetworkHints(inlineCidImages(unifyBold(bodyHtml), inline ?? [])),
    )
    return readerFrameDoc(sealedHtml, {
      note: sealed ? t("feed.imagesSealed", { count: sealed }) : null,
    })
  }, [bodyHtml, inline, t])

  const fetchingImages = enabled && images
  const [expired, setExpired] = useState(null)
  const holding = hold && Boolean(bodyHtml) && CID.test(bodyHtml) && !inline && expired !== id
  useEffect(() => {
    if (!holding || !fetchingImages) return undefined
    const timer = window.setTimeout(() => setExpired(id), HOLD_MAX)
    return () => window.clearTimeout(timer)
  }, [holding, fetchingImages, id])

  return {
    body,
    html: holding ? null : html,
    waiting: body === null || holding,
    failed: Boolean(body?.status && body.status !== STATUS.ready),
  }
}
