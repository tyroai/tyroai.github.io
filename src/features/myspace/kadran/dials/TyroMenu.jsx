import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import AiChat02Icon from "@hugeicons/core-free-icons/AiChat02Icon"
import AiMagicIcon from "@hugeicons/core-free-icons/AiMagicIcon"
import Video01Icon from "@hugeicons/core-free-icons/Video01Icon"
import Target02Icon from "@hugeicons/core-free-icons/Target02Icon"
import SparklesIcon from "@hugeicons/core-free-icons/SparklesIcon"
import { MenuGoo } from "./MenuGoo"

const MEET_ICON = { join: Video01Icon, prepare: AiChat02Icon, summary: AiMagicIcon }
// Her çipin rengi sayfanın kayıt tonlarından (kadranın lejantıyla aynı aile): tek palet yerine
// türüne göre renkli simge.
const TONE = {
  meet: "meeting",
  focus: "focus",
  leave: "leave",
  expense: "holiday",
  advance: "team-leave",
  meeting: "meeting",
  task: "task",
  voice: "celebration",
}
const MEET_LABEL = {
  join: "kadran.tyro.join",
  prepare: "kadran.act.prepare",
  summary: "calendar.summary",
}

/**
 * Küreye dokununca küreden doğan TYRO çipleri (ortak çerçeve yok): üst sırada en başta ana çip
 * (TYRO'ya anlat), ardından bağlama göre eylemler (Hazırlan · Katıl · Özet, Odak ekle), altında iki sıra "Yeni" (izin, masraf,
 * avans · toplantı, görev, sesli not). Çipler küreden renkli damlalar olarak yapışkan akar
 * (`MenuGoo`), birlikte söner. Kullanılamayan eylem çizilmez. Açılınca odak ilk çipe; ← → gezinir, ↑ ↓ sıra değiştirir,
 * Escape kapatır ve odağı küreye döndürür; dışarı dokunmak kapatır.
 */
export function TyroMenu({
  id,
  open,
  orbRef,
  meet,
  canFocus,
  onFocus,
  onAsk,
  onTell,
  creates = [],
  onClose,
  t,
}) {
  const node = useRef(null)
  // Kapanış da oynar: kapanırken 140 ms "closing" çizilir, sonra gizlenir.
  const [shown, setShown] = useState(open)
  if (open && !shown) setShown(true)
  useEffect(() => {
    if (open || !shown) return
    const id = setTimeout(() => setShown(false), 140)
    return () => clearTimeout(id)
  }, [open, shown])

  useLayoutEffect(() => {
    if (open) node.current?.querySelector("button:not(:disabled)")?.focus({ preventScroll: true })
  }, [open])

  useEffect(() => {
    if (!open) return
    const onDown = (e) => {
      if (node.current?.contains(e.target) || orbRef.current?.contains(e.target)) return
      onClose(false)
    }
    document.addEventListener("pointerdown", onDown)
    return () => document.removeEventListener("pointerdown", onDown)
  }, [open, onClose, orbRef])

  const onKey = (e) => {
    if (e.key === "Escape") {
      e.stopPropagation()
      onClose(true)
      return
    }
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      const rows = [...node.current.querySelectorAll(".im-row")]
      const at = rows.findIndex((r) => r.contains(document.activeElement))
      const next = rows[at + (e.key === "ArrowDown" ? 1 : -1)]
      next?.querySelector("button")?.focus()
      e.preventDefault()
      return
    }
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return
    const list = [...node.current.querySelectorAll("button:not(:disabled)")]
    const at = list.indexOf(document.activeElement)
    const next = list[(at + (e.key === "ArrowRight" ? 1 : list.length - 1)) % list.length]
    next?.focus()
    e.preventDefault()
  }
  const run = (fn) => () => {
    onClose(false)
    fn?.()
  }

  // Sıralar: bağlam, sonra "Yeni" üçerli. Her çipin sırası (`--i`) ve satırı (`--r`) girişi kademeler.
  const ctx = [
    // Ana çip en başta (ürün sahibi: hiyerarşinin başı): cümleyi forma çeviren "TYRO'ya anlat"
    // (Anlat yalnız Türkçe anlar; öteki dillerde sohbet). Bağlam çipleri ardından, sıraları aynı.
    onTell
      ? { key: "tell", icon: SparklesIcon, label: t("kadran.tyro.tell"), run: onTell, hero: true }
      : { key: "ask", icon: SparklesIcon, label: t("kadran.tyro.ask"), run: onAsk, hero: true },
    meet && {
      key: "meet",
      icon: MEET_ICON[meet.kind],
      label: t(MEET_LABEL[meet.kind]),
      run: meet.run,
    },
    canFocus && {
      key: "focus",
      icon: Target02Icon,
      label: t("kadran.tyro.addFocus"),
      run: onFocus,
    },
  ].filter(Boolean)
  const rows = [ctx, creates.slice(0, 3), creates.slice(3, 6)].filter((r) => r.length)
  const first = rows.map((_, r) => rows.slice(0, r).reduce((n, x) => n + x.length, 0))

  return (
    <div
      ref={node}
      id={id}
      className="in-menu"
      role="group"
      aria-label={t("kadran.tyro.menu")}
      hidden={!open && !shown}
      data-closing={!open && shown ? "" : undefined}
      onKeyDown={onKey}
    >
      <MenuGoo menuRef={node} open={open} />
      {rows.map((row, r) => (
        <div
          key={r}
          className="im-row"
          role={r ? "group" : undefined}
          aria-label={r === 1 ? t("insight.welcome.new") : undefined}
        >
          {row.map((c, k) => (
            <button
              key={c.key}
              type="button"
              className="im-c"
              data-hero={c.hero ? "" : undefined}
              data-tone={TONE[c.key]}
              data-key={c.key}
              style={{ "--i": first[r] + k, "--r": r }}
              onClick={run(c.run)}
            >
              <span className="im-c-ic" aria-hidden="true">
                <HugeiconsIcon icon={c.icon} size={14} strokeWidth={2} />
              </span>
              <span className="im-c-l">{c.label}</span>
            </button>
          ))}
        </div>
      ))}
    </div>
  )
}
