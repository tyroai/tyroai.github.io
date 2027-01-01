import { useEffect, useId, useMemo, useRef, useState } from "react"
import { AutoHeight } from "@/components/common/AutoHeight"
import { BottomSheet } from "@/components/common/BottomSheet"
import { Popover, PopoverAnchor, PopoverContent } from "@/components/ui/popover"
import { useIsMobile } from "@/hooks/use-mobile"
import { useHoverIntent } from "@/hooks/useHoverIntent"
import { useLocale } from "@/hooks/useLocale"
import { alignFor, roomiestSide } from "@/lib/placement"
import { claim, handedOff, release } from "@/lib/singleOpen"
import { PersonCard } from "./PersonCard"
import "./personPopover.css"

const CARD_SIZE = { width: 352, height: 560 }

export function PersonPopover({
  person,
  context,
  extraAction,
  side = "bottom",
  align = "start",
  hover = false,
  children,
}) {
  const { t } = useLocale()
  const id = useId()
  const mobile = useIsMobile()
  const [anchor, setAnchor] = useState(null)
  const [placed, setPlaced] = useState(side)
  const openAt = (el) => {
    claim(id, () => setAnchor(null))
    setPlaced(roomiestSide(el.getBoundingClientRect(), CARD_SIZE, side))
    setAnchor(el)
  }
  const [returnTo, setReturnTo] = useState(null)
  const virtualRef = useMemo(() => ({ current: anchor ?? returnTo }), [anchor, returnTo])
  const outside = useRef(false)
  const open = Boolean(anchor)
  const intent = useHoverIntent()
  const close = () => {
    intent.cancel()
    setAnchor(null)
    release(id)
  }
  useEffect(() => () => release(id), [id])
  const hoverClose = (e) => e.pointerType === "mouse" && intent.close(() => setAnchor(null))

  const trigger = {
    type: "button",
    "data-person-trigger": id,
    "aria-haspopup": "dialog",
    "aria-expanded": open,
    onClick: (e) => {
      e.stopPropagation()
      intent.cancel()
      const el = e.currentTarget
      setReturnTo(el)
      const pin = intent.isHover() && anchor === el
      intent.reset()
      if (pin) return
      if (anchor === el) close()
      else openAt(el)
    },
    ...(hover && {
      onPointerEnter: (e) => {
        if (e.pointerType !== "mouse" || (open && !intent.isHover())) return
        const el = e.currentTarget
        intent.open(() => {
          setReturnTo(el)
          openAt(el)
        })
      },
      onPointerLeave: hoverClose,
    }),
  }

  const card = (
    <PersonCard
      person={person}
      context={context}
      sheet={mobile}
      extraAction={
        extraAction && {
          ...extraAction,
          onClick: () => {
            close()
            extraAction.onClick()
          },
        }
      }
      onDone={close}
    />
  )

  if (mobile) {
    return (
      <>
        {children(trigger)}
        <BottomSheet open={open} onOpenChange={(next) => !next && close()} title={t("person.card")}>
          {open && card}
        </BottomSheet>
      </>
    )
  }

  return (
    <Popover open={open} onOpenChange={(next) => !next && close()}>
      <PopoverAnchor virtualRef={virtualRef} />
      {children(trigger)}
      { }
      <PopoverContent
        side={placed}
        align={alignFor(placed, align)}
        sideOffset={8}
        collisionPadding={12}
        aria-label={t("person.card")}
        className="pc-pop"
        onEscapeKeyDown={(e) => e.stopPropagation()}
        onPointerEnter={intent.cancel}
        onPointerLeave={hoverClose}
        onOpenAutoFocus={(e) => intent.isHover() && e.preventDefault()}
        onInteractOutside={(e) => {
          const target = e.target instanceof Element ? e.target : null
          if (target?.closest(`[data-person-trigger="${CSS.escape(id)}"]`)) {
            e.preventDefault()
            return
          }
          outside.current = true
        }}
        onCloseAutoFocus={(e) => {
          e.preventDefault()
          const el = returnTo
          const passed = handedOff(id)
          const refocus = !outside.current && !passed && !intent.isHover()
          if (refocus && el?.isConnected) el.focus({ preventScroll: true })
          outside.current = false
          intent.reset()
        }}
      >
        <AutoHeight className="pc-auto">{card}</AutoHeight>
      </PopoverContent>
    </Popover>
  )
}
