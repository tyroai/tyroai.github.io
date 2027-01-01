import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { formatFileSize } from "@/features/chat/composerFiles"
import { ImageLightbox } from "@/components/common/ImageLightbox"
import { isCompressibleImage } from "@/lib/copilot"

export function useReceiptPreview(list, { onRotate } = {}) {
  const [active, setActive] = useState(null)
  const opener = useRef(null)
  const [broken, setBroken] = useState(() => new Set())
  const [tabs] = useState(() => new Map())
  useEffect(
    () => () => {
      tabs.forEach((url) => URL.revokeObjectURL(url))
      tabs.clear()
    },
    [tabs],
  )

  const images = useMemo(
    () =>
      list
        .filter((f) => f.url && !broken.has(f.id))
        .map((f) => ({
          id: f.id,
          url: f.url,
          name: f.file.name,
          meta: formatFileSize(f.file.size),
          rotate: f.rotate ?? 0,
          rotatable: isCompressibleImage(f.file),
        })),
    [list, broken],
  )
  const inTab = useCallback((f) => !f.url || broken.has(f.id), [broken])
  const open = (f, from) => {
    if (!inTab(f)) {
      opener.current = from ?? document.activeElement
      return setActive(f.id)
    }
    let url = tabs.get(f.id)
    if (!url) {
      url = URL.createObjectURL(f.file)
      tabs.set(f.id, url)
    }
    window.open(url, "_blank", "noopener")
  }
  const markBroken = useCallback((id) => setBroken((s) => (s.has(id) ? s : new Set(s).add(id))), [])
  const viewer = (
    <ImageLightbox
      items={images}
      activeId={active}
      onActiveIdChange={setActive}
      onRotate={onRotate}
      zoomable
      onClose={() => {
        setActive(null)
        const back = opener.current
        requestAnimationFrame(() =>
          requestAnimationFrame(() => back?.isConnected && back.focus({ preventScroll: true })),
        )
      }}
    />
  )
  return { open, inTab, markBroken, viewer }
}
