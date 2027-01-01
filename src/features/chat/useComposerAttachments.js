import { useEffect, useRef, useState } from "react"
import { MAX_ATTACHMENT_BYTES, MAX_IMAGE_BYTES, isCompressibleImage } from "@/lib/copilot"
import { notify } from "@/lib/notify"
import { formatFileSize, revokePreview } from "./composerFiles"

export function useComposerAttachments({ t, rootRef, taRef }) {
  const fileInputRef = useRef(null)
  const [attachments, setAttachments] = useState([])
  const [dragging, setDragging] = useState(false)
  const [viewerId, setViewerId] = useState(null)
  const [brokenPreviews, setBrokenPreviews] = useState(() => new Set())

  const liveAttachments = useRef(attachments)
  useEffect(() => {
    liveAttachments.current = attachments
  }, [attachments])
  useEffect(() => () => liveAttachments.current.forEach(revokePreview), [])

  function openFilePicker() {
    fileInputRef.current?.click()
  }

  function addFiles(picked) {
    if (!picked || picked.length === 0) return
    const accepted = picked.filter((file) => {
      const cap = isCompressibleImage(file) ? MAX_IMAGE_BYTES : MAX_ATTACHMENT_BYTES
      if (file.size > cap) {
        notify.error(
          t("chat.attach.tooLarge")
            .replace("{name}", file.name)
            .replace("{size}", formatFileSize(cap)),
        )
        return false
      }
      return true
    })
    if (accepted.length > 0) {
      setAttachments((prev) => [
        ...prev,
        ...accepted.map((file) => ({
          id: crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`,
          file,
          name: file.name,
          size: file.size,
          type: file.type,
          previewUrl: file.type.startsWith("image/") ? URL.createObjectURL(file) : null,
        })),
      ])
    }
  }

  function handleFiles(e) {
    addFiles(Array.from(e.target.files || []))
    e.target.value = ""
  }

  const viewerOpenRef = useRef(false)
  useEffect(() => {
    viewerOpenRef.current = viewerId != null
  }, [viewerId])

  function handlePaste(e) {
    const files = Array.from(e.clipboardData?.files ?? [])
    if (files.length === 0) return
    if (viewerOpenRef.current) return
    const stamped = files.map((file) => {
      if (!isCompressibleImage(file)) return file
      const ext = (file.type.split("/")[1] || "png").replace("jpeg", "jpg")
      const now = new Date()
      const label = [now.getHours(), now.getMinutes(), now.getSeconds()]
        .map((n) => String(n).padStart(2, "0"))
        .join("")
      return new File([file], `${t("chat.attach.pastedImage")}-${label}.${ext}`, {
        type: file.type,
        lastModified: file.lastModified,
      })
    })
    e.preventDefault()
    addFiles(stamped)
  }

  const pasteRef = useRef(handlePaste)
  useEffect(() => {
    pasteRef.current = handlePaste
  })
  useEffect(() => {
    function onWindowPaste(e) {
      if (!e.clipboardData?.files?.length) return
      if (e.target === taRef.current) return
      const el = document.activeElement
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable))
        return
      const root = rootRef.current
      if (!root) return
      const shown = root.checkVisibility
        ? root.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })
        : root.getBoundingClientRect().height > 0
      if (!shown) return
      pasteRef.current(e)
    }
    window.addEventListener("paste", onWindowPaste)
    return () => window.removeEventListener("paste", onWindowPaste)
  }, [rootRef, taRef])

  const dragDepth = useRef(0)

  function handleDragEnter(e) {
    if (!e.dataTransfer?.types?.includes("Files")) return
    e.preventDefault()
    dragDepth.current += 1
    setDragging(true)
  }

  function handleDragOver(e) {
    if (!e.dataTransfer?.types?.includes("Files")) return
    e.preventDefault()
    e.dataTransfer.dropEffect = "copy"
  }

  function handleDragLeave() {
    dragDepth.current = Math.max(0, dragDepth.current - 1)
    if (dragDepth.current === 0) setDragging(false)
  }

  function handleDrop(e) {
    if (!e.dataTransfer?.types?.includes("Files")) return
    e.preventDefault()
    dragDepth.current = 0
    setDragging(false)
    addFiles(Array.from(e.dataTransfer.files || []))
  }

  function removeAttachment(id) {
    setAttachments((prev) => {
      prev.filter((a) => a.id === id).forEach(revokePreview)
      return prev.filter((a) => a.id !== id)
    })
  }

  function clear() {
    attachments.forEach(revokePreview)
    setAttachments([])
  }

  const imageAttachments = attachments
    .filter((a) => a.previewUrl && !brokenPreviews.has(a.id))
    .map((a) => ({ id: a.id, url: a.previewUrl, name: a.name, meta: formatFileSize(a.size) }))

  return {
    attachments,
    brokenPreviews,
    markBroken: (id) => setBrokenPreviews((prev) => new Set(prev).add(id)),
    dragging,
    dragHandlers: {
      onDragEnter: handleDragEnter,
      onDragOver: handleDragOver,
      onDragLeave: handleDragLeave,
      onDrop: handleDrop,
    },
    viewerId,
    setViewerId,
    imageAttachments,
    fileInputRef,
    openFilePicker,
    handleFiles,
    handlePaste,
    removeAttachment,
    clear,
  }
}
