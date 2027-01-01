import { useLayoutEffect, useRef, useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import SparklesIcon from "@hugeicons/core-free-icons/SparklesIcon"
import Clock01Icon from "@hugeicons/core-free-icons/Clock01Icon"
import Task01Icon from "@hugeicons/core-free-icons/Task01Icon"
import ArrowUp02Icon from "@hugeicons/core-free-icons/ArrowUp02Icon"
import { useRotation } from "./useTyroMood"

const ICONS = { spark: SparklesIcon, clock: Clock01Icon, task: Task01Icon, up: ArrowUp02Icon }
const EASE = "cubic-bezier(0.23, 1, 0.32, 1)"

/**
 * Tyro'nun balonu: maddeleri sırayla söyler (7 sn; üstündeyken ya da içinde odak varken bekler,
 * tıklayınca sonraki). İki satıra sığmayan metin üstüne gelince tam açılır. Maddenin eylemi varsa
 * yanında tek dokunuşluk düğme. Değişen madde alttan 4 px yükselerek belirir. Açılış balonu
 * (`intro`): yukarı ok küreyi gösterir, balona dokunmak halka menüyü açar (`onIntro`).
 */
export function TyroBubble({ items, hidden, onAct, onIntro, t, reduce }) {
  const { idx, step, pause } = useRotation(items.length, !hidden)
  const node = useRef(null)
  const i = idx % items.length
  const it = items[i]
  const sig = `${it.key}|${it.text}|${i}/${items.length}`
  // Dokunmatikte üstüne gelme yok: iki satıra sığmayan ya da eylemli madde ilk dokunuşta açılır
  // (eylem altında 44 px'lik kapsül olur), ikincisinde sıradakine geçer.
  const [open, setOpen] = useState(null)
  const isOpen = open === sig

  // Yeni madde: dokunuşla açılan kapanır (açıklık maddeye bağlı), dönüş sürer; alttan belirir.
  useLayoutEffect(() => {
    pause("open", false)
    if (!node.current?.contains(document.activeElement)) pause("focus", false)
    if (reduce || hidden || !node.current?.animate) return
    node.current.animate(
      [
        { opacity: 0, transform: "translate(-50%, 4px)" },
        { opacity: 1, transform: "translate(-50%, 0)" },
      ],
      { duration: 260, easing: EASE },
    )
  }, [sig, hidden, reduce, pause])

  const icon = it.icon && ICONS[it.icon]
  return (
    <div
      ref={node}
      className="in-bubble"
      hidden={hidden}
      data-open={isOpen ? "" : undefined}
      data-intro={it.intro ? "" : undefined}
      onClick={(e) => {
        if (e.target.closest("button")) return
        if (it.intro) return onIntro?.()
        const p = e.currentTarget.firstElementChild
        const touch = e.nativeEvent.pointerType && e.nativeEvent.pointerType !== "mouse"
        if (!isOpen && p && (p.scrollHeight > p.clientHeight + 1 || (touch && it.act))) {
          setOpen(sig)
          pause("open", true)
          return
        }
        setOpen(null)
        pause("open", false)
        step()
      }}
      onPointerEnter={(e) => e.pointerType === "mouse" && pause("hover", true)}
      onPointerLeave={(e) => {
        // Dokunmada "ayrılma" parmak kalkınca gelir: açılan madde açık kalır.
        if (e.pointerType !== "mouse") return
        pause("hover", false)
        pause("open", false)
        setOpen(null)
      }}
      onFocus={(e) => e.target.matches(":focus-visible") && pause("focus", true)}
      onBlur={() => pause("focus", false)}
    >
      <p className="ib-t">
        {icon && (
          <span className={`ib-ic k-${it.tone ?? "accent"}`}>
            <HugeiconsIcon icon={icon} size={13} strokeWidth={2} />
          </span>
        )}
        {it.text}
        {it.act && (
          <>
            {" "}
            <button type="button" className="ib-a" onClick={() => onAct(it.act)}>
              {t(it.label ?? "kadran.tyro.open")}
            </button>
          </>
        )}
      </p>
      {items.length > 1 && (
        <span className="ib-dots" aria-hidden="true">
          {items.map((x, k) => (
            <i key={x.key} className={k === i ? "on" : undefined} />
          ))}
        </span>
      )}
    </div>
  )
}
