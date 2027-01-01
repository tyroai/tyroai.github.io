import { lazy, Suspense, useEffect, useRef } from "react"
import { VoiceBeam } from "voice-glow"
import { HugeiconsIcon } from "@hugeicons/react"
import Attachment01Icon from "@hugeicons/core-free-icons/Attachment01Icon"
import { onFocusComposer } from "@/lib/chatBus"
import { ImageLightbox } from "@/components/common/ImageLightbox"
import { useLocale } from "@/hooks/useLocale"
import { useIsMobile } from "@/hooks/use-mobile"
import { useToastAvoid } from "@/hooks/useToastAvoid"
import { cn } from "@/lib/utils"
import { AttachmentTray } from "./AttachmentTray"
import { ComposerInput } from "./ComposerInput"
import { ComposerToolbar } from "./ComposerToolbar"
import { useComposerAttachments } from "./useComposerAttachments"
import { useComposerDictation } from "./useComposerDictation"
import { useComposerTemplate } from "./useComposerTemplate"
import { useReferencePicker } from "./useReferencePicker"

const ReferencePicker = lazy(() => import("./ReferencePicker"))
const ComposerTemplate = lazy(() => import("./ComposerTemplate"))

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
  const rootRef = useRef(null)
  useToastAvoid(rootRef, "bottom")
  const tplRef = useRef(null)
  const tpl = useComposerTemplate({ value, onChange })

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

  const dictation = useComposerDictation({
    t,
    locale,
    value,
    onChange,
    taRef,
    disabled,
    onMicToggle,
  })
  const { speech } = dictation
  const picker = useReferencePicker({
    value,
    onChange,
    taRef,
    disabled,
    listening: speech.isListening,
  })
  const files = useComposerAttachments({ t, rootRef, taRef })

  function handleMicClick() {
    picker.closePicker()
    dictation.toggle()
  }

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
  }, [value, isMobile, tpl.request])

  useEffect(() => {
    if (typeof window === "undefined") return
    const isTouch = "ontouchstart" in window || !window.matchMedia("(pointer: fine)").matches
    if (!isTouch) taRef.current?.focus()
  }, [])

  function handleKeyDown(e) {
    if (e.nativeEvent?.isComposing || e.keyCode === 229) return

    if (picker.pickerOpen) {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        e.stopPropagation()
        return
      }
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault()
        picker.pickerRef.current?.move(e.key === "ArrowDown" ? 1 : -1)
        return
      }
      if (e.altKey && (e.key === "ArrowRight" || e.key === "ArrowLeft")) {
        e.preventDefault()
        if (e.key === "ArrowRight") picker.pickerRef.current?.nextTab()
        else picker.pickerRef.current?.prevTab()
        return
      }
      if (e.key === "Enter" && e.shiftKey) {
        picker.closePicker()
        return
      }
      if (e.key === "Enter" || e.key === "Tab") {
        e.preventDefault()
        if (!picker.pickerRef.current?.pick()) picker.closePicker()
        return
      }
      if (e.key === "Escape") {
        e.preventDefault()
        e.stopPropagation()
        picker.closePicker()
        return
      }
    }

    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      if (!disabled && (value.trim() || files.attachments.length > 0)) {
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
    if (disabled) return
    if (tpl.request) {
      const text = tplRef.current?.submit()
      if (!text) return
      const message = tpl.compose(text)
      tpl.sent()
      onSend?.(files.attachments, message)
      files.clear()
      return
    }
    picker.reset()
    dictation.endForSend()
    onSend?.(files.attachments)
    files.clear()
  }

  const hasContent = !!tpl.request || value.trim().length > 0 || files.attachments.length > 0

  return (
    <VoiceBeam
      className={cn("w-full", className)}
      stream={dictation.beamStream}
      processing={dictation.beamProcessing}
      idle={0}
      paused={!dictation.beamStream && !dictation.beamProcessing}
      {...dictation.beamColors}
    >
      {
}
      <div
        ref={rootRef}
        data-tour="chat-composer"
        data-listening={speech.isListening ? "" : undefined}
        className="composer-beam relative w-full rounded-2xl"
        {...files.dragHandlers}
      >
        {
}
        {files.dragging && (
          <div className="pointer-events-none absolute inset-0 z-20 grid place-items-center rounded-2xl bg-brand/10 backdrop-blur-[2px]">
            {
}
            <span className="absolute inset-[0.1875rem] rounded-[0.875rem] border-2 border-dashed border-brand/55" />
            {
}
            <span className="relative flex items-center gap-2 rounded-full border border-brand/30 bg-card px-3.5 py-1.5 text-[0.8125rem] font-semibold text-foreground shadow-sm">
              <HugeiconsIcon
                icon={Attachment01Icon}
                className="size-4 text-brand"
                strokeWidth={2}
              />
              {t("chat.attach.dropHere")}
            </span>
          </div>
        )}
        {
}
        <ImageLightbox
          items={files.imageAttachments}
          activeId={files.viewerId}
          onActiveIdChange={files.setViewerId}
          onClose={() => files.setViewerId(null)}
        />
        {
}
        {picker.pickerOpen && (
          <Suspense fallback={null}>
            <ReferencePicker
              ref={picker.pickerRef}
              anchorRef={rootRef}
              agentName={agentName}
              query={picker.refQuery}
              onPick={picker.insertReference}
              autoFocusSearch={picker.refFromButton}
              onActiveOptionChange={picker.setActiveOption}
              onClose={() => picker.closePicker()}
            />
          </Suspense>
        )}
        {
}
        <div className="w-full overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
          <AttachmentTray
            attachments={files.attachments}
            brokenPreviews={files.brokenPreviews}
            onPreview={files.setViewerId}
            onPreviewBroken={files.markBroken}
            onRemove={files.removeAttachment}
          />

          {
}
          <div className="relative px-4 pt-3 sm:px-6 sm:pt-4 @max-3xl/chat:px-3.5 @max-3xl/chat:pt-2.5">
            {tpl.request ? (
              <Suspense fallback={<div className="min-h-6" />}>
                <ComposerTemplate
                  key={tpl.request.id}
                  ref={tplRef}
                  request={tpl.request}
                  onClose={tpl.close}
                  onSubmit={handleSendClick}
                />
              </Suspense>
            ) : (
              <ComposerInput
                ref={taRef}
                value={value}
                onChange={onChange}
                picker={picker}
                speech={speech}
                onKeyDown={handleKeyDown}
                onPaste={files.handlePaste}
              />
            )}
          </div>

          <ComposerToolbar
            agent={agent}
            onAgentChange={onAgentChange}
            disabled={disabled}
            onAttach={files.openFilePicker}
            refOpen={picker.pickerOpen}
            onRefToggle={picker.toggleFromButton}
            onOpenPromptLab={
              onOpenPromptLab
                ? () => {
                    picker.closePicker()
                    onOpenPromptLab()
                  }
                : undefined
            }
            promptLabOpen={promptLabOpen}
            micUsable={dictation.micUsable}
            listening={speech.isListening}
            onMic={handleMicClick}
            canSend={hasContent}
            onSend={handleSendClick}
            locked={!!tpl.request}
          />

          <input
            ref={files.fileInputRef}
            type="file"
            multiple
            className="hidden"
            onChange={files.handleFiles}
          />
        </div>
      </div>
    </VoiceBeam>
  )
}
