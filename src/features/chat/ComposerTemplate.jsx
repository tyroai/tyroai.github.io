import { useEffect, useImperativeHandle, useRef } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon"
import PencilEdit02Icon from "@hugeicons/core-free-icons/PencilEdit02Icon"
import { TemplatePrompt } from "@/features/myspace/TemplatePrompt"
import { useLocale } from "@/hooks/useLocale"
import { usePromptTemplate } from "@/hooks/usePromptTemplate"

const ICON_BTN =
  "grid size-7 place-items-center rounded-lg text-muted-foreground/70 transition focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-foreground/40 [@media(pointer:coarse)]:size-9"

export default function ComposerTemplate({ ref, request, onClose, onSubmit }) {
  const { t } = useLocale()
  const rootRef = useRef(null)
  const draft = usePromptTemplate(rootRef, request)
  const { tpl } = draft

  useImperativeHandle(ref, () => ({ submit: draft.submit }))

  useEffect(() => {
    if (window.matchMedia("(pointer: fine)").matches)
      rootRef.current?.querySelector("[data-slot-name]")?.focus({ preventScroll: true })
  }, [])

  if (!tpl) return null

  const sentence = (
    <TemplatePrompt
      tkey={tpl.key}
      values={tpl.values}
      onChange={draft.setSlot}
      forcedOpen={tpl.open}
      onForcedClose={draft.closeForced}
      onEditText={() => onClose(draft.asText())}
    />
  )

  function onKeyDown(e) {
    if (e.key === "Escape" && e.nativeEvent.defaultPrevented) e.stopPropagation()
    if (
      e.key === "Enter" &&
      !e.shiftKey &&
      !e.nativeEvent.isComposing &&
      e.target.tagName === "INPUT" &&
      e.target.dataset.slotName
    ) {
      e.preventDefault()
      onSubmit()
    }
  }

  return (
    <div ref={rootRef} onKeyDown={onKeyDown} className="flex items-start gap-1.5">
      <div className="-ml-1.5 flex shrink-0 flex-col items-center gap-0.5 [@media(pointer:coarse)]:-ml-2">
        <button
          type="button"
          onClick={() => onClose(draft.asText())}
          aria-label={t("myspace.template.edit")}
          title={t("myspace.template.edit")}
          className={`${ICON_BTN} hover:bg-accent hover:text-foreground`}
        >
          <HugeiconsIcon icon={PencilEdit02Icon} className="size-[1.0625rem]" strokeWidth={1.8} />
        </button>
        <button
          type="button"
          onClick={() => onClose()}
          aria-label={t("myspace.template.clear")}
          title={t("myspace.template.clear")}
          className={`${ICON_BTN} hover:bg-destructive/10 hover:text-destructive`}
        >
          <HugeiconsIcon icon={Cancel01Icon} className="size-4" strokeWidth={1.9} />
        </button>
      </div>
      {request.prefix ? (
        <div className="min-w-0 flex-1">
          { }
          <p className="mb-1.5 line-clamp-3 whitespace-pre-wrap text-[0.875rem] text-muted-foreground [overflow-wrap:anywhere]">
            {request.prefix}
          </p>
          {sentence}
        </div>
      ) : (
        sentence
      )}
    </div>
  )
}
