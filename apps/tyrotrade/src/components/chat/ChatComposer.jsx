import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from "react"
import { motion, AnimatePresence } from "motion/react"
import { toast } from "sonner"
import { HugeiconsIcon } from "@hugeicons/react"
import ArrowUp01Icon from "@hugeicons/core-free-icons/ArrowUp01Icon"
import Attachment01Icon from "@hugeicons/core-free-icons/Attachment01Icon"
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon"
import File01Icon from "@hugeicons/core-free-icons/File01Icon"
import Maximize01Icon from "@hugeicons/core-free-icons/Maximize01Icon"
import Mic01Icon from "@hugeicons/core-free-icons/Mic01Icon"
import MicOff01Icon from "@hugeicons/core-free-icons/MicOff01Icon"
import { onFocusComposer } from "@/lib/chatBus"
import { Textarea } from "@/components/ui/textarea"
import { ComposerPlus } from "./ComposerPlus"
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card"
import { ImageLightbox } from "@/components/common/ImageLightbox"
import { Button } from "@/components/ui/button"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { AgentSelect } from "./AgentSelect"
import { useLocale } from "@/hooks/useLocale"
import { useSpeechRecognition } from "@/hooks/useSpeechRecognition"
import { useIsMobile } from "@/hooks/use-mobile"
import { cn } from "@/lib/utils"
import { MAX_ATTACHMENT_BYTES, MAX_IMAGE_BYTES, isCompressibleImage } from "@/lib/copilot"
import { bcp47 } from "@/lib/intl-cache"

const ReferencePicker = lazy(() => import("./ReferencePicker"))

const MAX_REF_QUERY = 32

function caretOf(ta, value) {
  return ta?.selectionStart ?? value.length
}

function AttachmentChip({ att, onPreview, onRemove, onPreviewBroken }) {
  const { t } = useLocale()
  const label = (
    <>
      {
}
      {att.previewUrl ? (
        <img
          src={att.previewUrl}
          alt=""
          onError={onPreviewBroken}
          className="size-6 shrink-0 rounded-md border border-border/60 object-cover"
        />
      ) : (
        <HugeiconsIcon icon={File01Icon} className="size-3.5 shrink-0 text-brand-deep" strokeWidth={1.6} />
      )}
      <span className="max-w-[10rem] truncate font-medium" title={att.name}>
        {att.name}
      </span>
      <span className="tabular-nums text-muted-foreground">{formatFileSize(att.size)}</span>
    </>
  )

  return (
    <div className="group inline-flex max-w-full items-center rounded-lg border border-border bg-card pr-1 text-xs">
      {onPreview ? (
        <HoverCard openDelay={280} closeDelay={60}>
          <HoverCardTrigger asChild>
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.focus()
                onPreview()
              }}
              aria-haspopup="dialog"
              aria-label={`${t("chat.attach.preview")} — ${att.name}`}
              className="flex min-w-0 items-center gap-2 rounded-l-lg py-1 pl-2 pr-1.5 transition hover:bg-accent/60 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand"
            >
              {label}
            </button>
          </HoverCardTrigger>
          {
}
          <HoverCardContent side="top" align="start" sideOffset={10} className="w-auto max-w-[20rem] p-2">
            <img
              src={att.previewUrl}
              alt=""
              className="max-h-[13.75rem] max-w-[18.75rem] rounded-lg object-contain"
            />
            <p className="mt-1.5 flex items-center gap-1.5 px-0.5 text-[0.6875rem] text-muted-foreground">
              <HugeiconsIcon icon={Maximize01Icon} className="size-3 shrink-0" strokeWidth={2} />
              {t("chat.attach.enlarge")}
            </p>
          </HoverCardContent>
        </HoverCard>
      ) : (
        <div className="flex min-w-0 items-center gap-2 py-1 pl-2 pr-1.5">{label}</div>
      )}
      <button
        type="button"
        onClick={onRemove}
        aria-label={t("chat.attach.remove")}
        className="grid size-5 shrink-0 place-items-center rounded-full text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive"
      >
        <HugeiconsIcon icon={Cancel01Icon} className="size-3" strokeWidth={2} />
      </button>
    </div>
  )
}

function revokePreview(att) {
  if (att?.previewUrl) URL.revokeObjectURL(att.previewUrl)
}

function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`
}

export function ChatComposer({
  value,
  onChange,
  onSend,
  agent,
  agentName,
  onAgentChange,
  onMicToggle,
  onOpenPromptLab,
  promptLabOpen,
  disabled,
  className,
}) {
  const { t, locale } = useLocale()
  const isMobile = useIsMobile()
  const taRef = useRef(null)
  const fileInputRef = useRef(null)
  const [attachments, setAttachments] = useState([])
  const [dragging, setDragging] = useState(false)
  const [viewerId, setViewerId] = useState(null)
  const [brokenPreviews, setBrokenPreviews] = useState(() => new Set())

  useEffect(() => {
    return onFocusComposer((e) => {
      const ta = taRef.current
      if (!ta) return
      ta.focus()
      const hit = e?.detail?.selectPlaceholder ? ta.value.match(/\[[^\]]+\]/) : null
      const start = hit ? hit.index : ta.value.length
      const end = hit ? hit.index + hit[0].length : ta.value.length
      try {
        ta.setSelectionRange(start, end)
      } catch {
      }
    })
  }, [])

  const valueRef = useRef(value)
  useEffect(() => {
    valueRef.current = value
  }, [value])

  const unsupportedToastShownRef = useRef(false)

  const speech = useSpeechRecognition({
    lang: bcp47(locale),
    continuous: true,
    interimResults: true,
    onResult: ({ final, isFinal }) => {
      if (!isFinal || !final) return
      const prev = valueRef.current ?? ""
      const sep = prev.length === 0 || /\s$/.test(prev) ? "" : " "
      const next = prev + sep + final
      onChange?.(next)
      if (typeof window !== "undefined" && window.matchMedia?.("(pointer: fine)").matches) {
        requestAnimationFrame(() => {
          const ta = taRef.current
          if (!ta) return
          ta.focus()
          ta.setSelectionRange(next.length, next.length)
        })
      }
    },
    onError: (code) => {
      if (code === "aborted") return
      const keyMap = {
        "not-allowed": "chat.mic.error.permission",
        "no-speech": "chat.mic.error.noSpeech",
        "audio-capture": "chat.mic.error.noMic",
        network: "chat.mic.error.network",
        "language-not-supported": "chat.mic.error.lang",
        "not-supported": "chat.mic.error.unsupported",
      }
      const key = keyMap[code] || "chat.mic.error.unknown"
      if (code === "no-speech") toast(t(key))
      else toast.error(t(key))
    },
  })

  const [refAt, setRefAt] = useState(null)
  const pickerRef = useRef(null)
  const dismissedRef = useRef(null)
  const [refFromButton, setRefFromButton] = useState(false)
  const [activeOption, setActiveOption] = useState(null)
  const caretRef = useRef(null)

  const [refQuery, setRefQuery] = useState("")
  const pickerOpen = refAt != null && !speech.isListening

  useLayoutEffect(() => {
    const pos = caretRef.current
    if (pos == null) return
    caretRef.current = null
    const ta = taRef.current
    if (!ta) return
    ta.focus()
    try {
      ta.setSelectionRange(pos, pos)
    } catch {
    }
  }, [value])

  function syncPicker(text, caret) {
    if (disabled || speech.isListening) return closePicker(false)
    if (dismissedRef.current != null && text[dismissedRef.current] !== "/") {
      dismissedRef.current = null
    }
    if (refAt == null) {
      const prev = text[caret - 1]
      if (prev !== "/") return
      if (dismissedRef.current === caret - 1) return
      const before = text[caret - 2]
      if (before !== undefined && !/\s/.test(before)) return
      dismissedRef.current = null
      setRefFromButton(false)
      setRefQuery("")
      return setRefAt(caret - 1)
    }
    if (text[refAt] !== "/" || caret <= refAt) return closePicker(false)
    const q = text.slice(refAt + 1, caret)
    if (q.includes("\n") || q.length > MAX_REF_QUERY) return closePicker(false)
    if (q === " ") return closePicker(false)
    setRefQuery(q)
  }

  function closePicker(dismiss = true) {
    const at = refAt
    const undoSlash = refFromButton && refQuery === "" && at != null && value[at] === "/"
    if (dismiss && at != null && !undoSlash) dismissedRef.current = at
    setRefAt(null)
    setRefQuery("")
    if (undoSlash) {
      caretRef.current = at
      dismissedRef.current = null
      onChange?.(value.slice(0, at) + value.slice(at + 1))
    }
    if (document.activeElement?.closest?.("[data-ref-layer]")) taRef.current?.focus()
  }

  function insertReference(row) {
    if (refAt == null) return
    const end = refAt + 1 + refQuery.length
    const head = value.slice(0, refAt)
    const tail = value.slice(end)
    const glue = head && !/\s$/.test(head) ? " " : ""
    const text = `${glue}${row.token} `
    caretRef.current = (head + text).length
    dismissedRef.current = null
    onChange?.(head + text + tail)
    setRefAt(null)
  }


  function handleMicClick() {
    closePicker()
    if (!speech.isSupported) {
      if (!unsupportedToastShownRef.current) {
        toast.error(t("chat.mic.error.unsupported"))
        unsupportedToastShownRef.current = true
      }
      return
    }
    const nextListening = !speech.isListening
    if (nextListening) speech.start()
    else speech.stop()
    onMicToggle?.(nextListening)
  }

  useEffect(() => {
    if (disabled && speech.isListening) speech.abort()
  }, [disabled, speech])

  useEffect(() => {
    const el = taRef.current
    if (!el) return
    const max = (isMobile ? 2 : 6) * 24
    function fit() {
      if (!el.clientWidth) return
      el.style.height = "auto"
      el.style.height = Math.min(el.scrollHeight, max) + "px"
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    return () => ro.disconnect()
  }, [value, isMobile])

  useEffect(() => {
    if (typeof window === "undefined") return
    const isTouch = "ontouchstart" in window || !window.matchMedia("(pointer: fine)").matches
    if (!isTouch) taRef.current?.focus()
  }, [])


  function handleKeyDown(e) {
    if (e.nativeEvent?.isComposing || e.keyCode === 229) return

    if (pickerOpen) {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        e.stopPropagation()
        return
      }
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault()
        pickerRef.current?.move(e.key === "ArrowDown" ? 1 : -1)
        return
      }
      if (e.altKey && (e.key === "ArrowRight" || e.key === "ArrowLeft")) {
        e.preventDefault()
        if (e.key === "ArrowRight") pickerRef.current?.nextTab()
        else pickerRef.current?.prevTab()
        return
      }
      if (e.key === "Enter" && e.shiftKey) {
        closePicker()
        return
      }
      if (e.key === "Enter" || e.key === "Tab") {
        e.preventDefault()
        if (!pickerRef.current?.pick()) closePicker()
        return
      }
      if (e.key === "Escape") {
        e.preventDefault()
        e.stopPropagation()
        closePicker()
        return
      }
    }

    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      if (!disabled && (value.trim() || attachments.length > 0)) {
        handleSendClick()
      }
      return
    }
    if (e.key === "Tab" && !e.altKey && !e.metaKey && !e.ctrlKey) {
      const ta = taRef.current
      if (!ta) return
      const fields = [...ta.value.matchAll(/\[[^\]\n]{1,40}\]/g)]
      if (fields.length === 0) return
      e.preventDefault()
      const caret = ta.selectionStart ?? 0
      const next = e.shiftKey
        ? ([...fields].reverse().find((m) => m.index < caret) ?? fields[fields.length - 1])
        : (fields.find((m) => m.index >= caret + 1) ?? fields[0])
      try {
        ta.setSelectionRange(next.index, next.index + next[0].length)
      } catch {
      }
    }
  }

  function handleSendClick() {
    setRefAt(null)
    if (speech.isListening) speech.abort()
    onSend?.(attachments)
    attachments.forEach(revokePreview)
    setAttachments([])
  }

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
        toast.error(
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

  const rootRef = useRef(null)
  const viewerOpenRef = useRef(false)
  useEffect(() => {
    viewerOpenRef.current = viewerId != null
  }, [viewerId])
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
  }, [])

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

  const hasContent = value.trim().length > 0 || attachments.length > 0
  const imageAttachments = attachments
    .filter((a) => a.previewUrl && !brokenPreviews.has(a.id))
    .map((a) => ({ id: a.id, url: a.previewUrl, name: a.name, meta: formatFileSize(a.size) }))

  const toggleRef = () => {
    if (pickerOpen) {
      closePicker()
      return
    }
    const caret = caretOf(taRef.current, value)
    const head = value.slice(0, caret)
    const glue = head && !/\s$/.test(head) ? " " : ""
    caretRef.current = head.length + glue.length + 1
    dismissedRef.current = null
    setRefFromButton(true)
    setRefQuery("")
    onChange?.(`${head}${glue}/${value.slice(caret)}`)
    setRefAt(head.length + glue.length)
  }
  const openLab = () => {
    closePicker()
    onOpenPromptLab?.()
  }

  return (
    <div
      ref={rootRef}
      className={cn("composer-beam relative w-full rounded-2xl", className)}
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {
}
      {dragging && (
        <div className="pointer-events-none absolute inset-0 z-20 grid place-items-center rounded-2xl bg-brand/10 backdrop-blur-[2px]">
          {
}
          <span className="absolute inset-[0.1875rem] rounded-[0.875rem] border-2 border-dashed border-brand/55" />
          {
}
          <span className="relative flex items-center gap-2 rounded-full border border-brand/30 bg-card px-3.5 py-1.5 text-[0.78125rem] font-semibold text-foreground shadow-sm">
            <HugeiconsIcon icon={Attachment01Icon} className="size-4 text-brand" strokeWidth={2} />
            {t("chat.attach.dropHere")}
          </span>
        </div>
      )}
      {
}
      <ImageLightbox
        items={imageAttachments}
        activeId={viewerId}
        onActiveIdChange={setViewerId}
        onClose={() => setViewerId(null)}
      />
      {
}
      {pickerOpen && (
        <Suspense fallback={null}>
          <ReferencePicker
            ref={pickerRef}
            anchorRef={rootRef}
            agentName={agentName}
            query={refQuery}
            onPick={insertReference}
            autoFocusSearch={refFromButton}
            onActiveOptionChange={setActiveOption}
            onClose={() => closePicker()}
          />
        </Suspense>
      )}
      {
}
      <div
        className="w-full overflow-hidden rounded-2xl border border-border bg-card shadow-sm"
      >
{ }
      <AnimatePresence initial={false}>
        {attachments.length > 0 && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden border-b border-border/60 bg-muted/20"
          >
            <div className="flex flex-wrap gap-2 px-4 py-2.5 sm:px-6">
              {attachments.map((att) => (
                <AttachmentChip
                  key={att.id}
                  att={brokenPreviews.has(att.id) ? { ...att, previewUrl: null } : att}
                  onPreview={
                    att.previewUrl && !brokenPreviews.has(att.id)
                      ? () => setViewerId(att.id)
                      : undefined
                  }
                  onPreviewBroken={() =>
                    setBrokenPreviews((prev) => new Set(prev).add(att.id))
                  }
                  onRemove={() => removeAttachment(att.id)}
                />
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {
}
      <div className="relative px-4 pt-3 sm:px-6 sm:pt-4 @max-3xl/chat:px-3.5 @max-3xl/chat:pt-2.5">
        <Textarea
          ref={taRef}
          value={value}
          onChange={(e) => {
            onChange?.(e.target.value)
            syncPicker(e.target.value, e.target.selectionStart ?? e.target.value.length)
          }}
          onKeyUp={(e) => syncPicker(e.target.value, e.target.selectionStart ?? 0)}
          onClick={(e) => syncPicker(e.target.value, e.target.selectionStart ?? 0)}
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          placeholder={
            speech.isListening
              ? speech.interim
                ? ""
                : t("chat.mic.listeningPlaceholder")
              : t("chat.placeholder")
          }
          rows={1}
          inputMode="text"
          enterKeyHint="send"
          autoCapitalize="sentences"
          autoCorrect="on"
          spellCheck
          aria-multiline="true"
          aria-label={t("chat.placeholder")}
          role={pickerOpen ? "combobox" : undefined}
          aria-expanded={pickerOpen ? true : undefined}
          aria-controls={pickerOpen ? "ref-list" : undefined}
          aria-activedescendant={pickerOpen ? (activeOption ?? undefined) : undefined}
          className="composer-input relative z-[1] min-h-[1.5rem] resize-none border-0 bg-transparent dark:bg-transparent px-0 py-0 text-[1rem] sm:text-base leading-6 shadow-none focus-visible:ring-0 focus-visible:border-0"
        />
        {speech.isListening && speech.interim && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-4 top-3 select-none whitespace-pre-wrap break-words text-[1rem] leading-6 text-foreground/55 sm:inset-x-6 sm:top-4 sm:text-base @max-3xl/chat:inset-x-3.5 @max-3xl/chat:top-2.5"
          >
            <span className="invisible">
              {value ? value + (/\s$/.test(value) ? "" : " ") : ""}
            </span>
            <span>{speech.interim}</span>
          </div>
        )}
      </div>

      { }
      <div className="flex items-center justify-between gap-2 py-2 pe-3 ps-4 sm:py-2.5 sm:pe-5 sm:ps-6 @max-3xl/chat:py-1.5 @max-3xl/chat:pe-2.5 @max-3xl/chat:ps-3.5">
        {
}
        <ComposerPlus
          onAttach={openFilePicker}
          onRefToggle={toggleRef}
          refDisabled={disabled}
          onOpenPromptLab={onOpenPromptLab ? openLab : undefined}
          active={pickerOpen || Boolean(promptLabOpen)}
        />
        <div className="flex min-w-0 items-center gap-1 sm:gap-1.5">
          { }
          <AgentSelect value={agent} onChange={onAgentChange} />
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={handleMicClick}
                disabled={disabled}
                aria-label={
                  !speech.isSupported
                    ? t("chat.mic.unsupported")
                    : speech.isListening
                      ? t("chat.mic.stop")
                      : t("chat.mic.start")
                }
                aria-pressed={speech.isListening}
                data-mic-state={
                  !speech.isSupported
                    ? "unsupported"
                    : speech.isListening
                      ? "listening"
                      : "idle"
                }
                className={cn(
                  "relative size-9 rounded-full text-muted-foreground transition-colors hover:text-foreground @max-3xl/chat:size-8",
                  speech.isListening && "bg-brand-via/15 text-brand-deep hover:text-brand-deep",
                  !speech.isSupported &&
                    "opacity-50 cursor-not-allowed hover:text-muted-foreground",
                )}
              >
                {speech.isListening ? (
                  <span aria-hidden="true" className="mic-bars relative z-[1]">
                    <span />
                    <span />
                    <span />
                    <span />
                  </span>
                ) : (
                  <HugeiconsIcon
                    icon={speech.isSupported ? Mic01Icon : MicOff01Icon}
                    className="relative z-[1] size-[1.125rem]"
                  />
                )}
                {speech.isListening && (
                  <span aria-hidden="true" className="mic-listening-pulse" />
                )}
              </Button>
            </TooltipTrigger>
            <TooltipContent side="top" sideOffset={6}>
              {!speech.isSupported
                ? t("chat.mic.unsupported")
                : speech.isListening
                  ? t("chat.tooltip.micStop")
                  : t("chat.tooltip.mic")}
            </TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                onClick={handleSendClick}
                disabled={disabled || !hasContent}
                aria-label={t("chat.send")}
                className={cn(
                  "size-9 rounded-full bg-gradient-to-br from-brand-from via-brand-via to-brand-to p-0 text-white shadow-sm @max-3xl/chat:size-8",
                  "duration-200 ease-linear hover:brightness-110 hover:text-white",
                  "disabled:opacity-40 disabled:cursor-not-allowed",
                )}
              >
                <HugeiconsIcon icon={ArrowUp01Icon} className="size-5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="top" sideOffset={6}>
              {t("chat.send")}
            </TooltipContent>
          </Tooltip>
        </div>
      </div>

      { }
      <input
        ref={fileInputRef}
        type="file"
        multiple
        className="hidden"
        onChange={handleFiles}
      />
      </div>
    </div>
  )
}
