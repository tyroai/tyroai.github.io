import { useRef } from "react"
import { motion, useReducedMotion } from "motion/react"
import { HugeiconsIcon } from "@hugeicons/react"
import AiChat02Icon from "@hugeicons/core-free-icons/AiChat02Icon"
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon"
import CheckmarkCircle02Icon from "@hugeicons/core-free-icons/CheckmarkCircle02Icon"
import RefreshIcon from "@hugeicons/core-free-icons/RefreshIcon"
import { ErrorCause } from "@/components/common/ErrorCause"
import { useLocale } from "@/hooks/useLocale"
import { cn } from "@/lib/utils"
import { usePhone } from "../layout/phone"
import { describe } from "../recordText"
import { ERP_ICON } from "../request/erp/erpIcon"
import { useArrivalCue } from "./useArrivalCue"

const ACTION =
  "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-[0.75rem] font-semibold text-brand-ink transition hover:bg-brand/[0.09] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 disabled:opacity-60 pointer-coarse:h-11 pointer-coarse:px-4"

/** Yeni kaydın kısa adı: masraf ve avansta numara; izinde tür · tarih aralığı (kimliği okunmaz). */
function arrivalName(record, t, locale) {
  if (record.kind !== "leave" && record.number) return record.number
  const { title, sub } = describe(record, t, locale)
  return `${title} · ${sub}`
}

/**
 * Profil başlığının altındaki ince durum satırı — yeni talep sohbette başlatıldıktan sonra
 * (`useNewRecordWatch`): beklerken "Talebin TYRO'da… · Yenile", kayıt ERP'den gelince
 * "Yeni kayıt: TYIK-062415 · Aç" (ayrıntıyı açar). × satırı kapatır ve yoklamayı bitirir.
 * `failed`: son yoklama okunamadı — sayfa yerinde kalır, satır bunu ve nedenini (`failDetail`) söyler.
 * `via`: "erp" — talep sohbete uğramadan ERP'ye yazıldı ("ERP'ye işlendi…").
 * Kayıt gelince satır başka bir hâle geçer (yeşil ton, dolu "Aç"), bir kez canlanır; satır gözden
 * uzaksa bildirim de çıkar (`useArrivalCue`).
 */
// Gelen kaydın "Aç"ı: satırdaki tek dolu düğme, durumun (başarı) renginde; yazı AA (açıkta koyu
// yeşil zemin + beyaz, koyuda açık yeşil zemin + koyu yazı).
const OPEN =
  "inline-flex h-8 shrink-0 items-center rounded-full bg-success-ink px-3.5 text-[0.75rem] font-semibold text-white transition-[background-color] hover:bg-success-ink/90 dark:bg-success dark:text-background dark:hover:bg-success/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-success/40 pointer-coarse:h-11 pointer-coarse:px-4"

export function RequestWatchLine({
  arrived,
  busy,
  failed = false,
  failDetail = null,
  via = "chat",
  onRefresh,
  onOpen,
  onDismiss,
}) {
  const { t, locale } = useLocale()
  // Telefonda sayfanın dili: çerçevesiz dolgu ve bölüm arası 16 px.
  const phone = usePhone()
  const calm = useReducedMotion()
  const box = useRef(null)
  const name = arrived ? arrivalName(arrived, t, locale) : ""
  useArrivalCue({ arrived, name, via, lineRef: box, onOpen })
  return (
    <motion.div
      ref={box}
      // Kayıt gelince bir kez: hafif büyüyüp yerine oturur (yalnız gelişte; bekleme sessiz).
      key={arrived ? `arrived-${arrived.id}` : "waiting"}
      initial={arrived && !calm ? { scale: 0.97 } : false}
      animate={{ scale: 1 }}
      transition={{ type: "spring", stiffness: 420, damping: 24 }}
      className={cn(
        "relative flex min-w-0 items-center gap-2 overflow-hidden rounded-2xl border py-1 pe-1 ps-2 text-[0.8125rem] text-foreground/80",
        arrived
          ? "border-success/25 bg-success/[0.07] text-foreground"
          : phone
            ? "border-transparent bg-muted/60"
            : "border-border/70 bg-card",
        "mt-5",
      )}
    >
      {arrived && !calm && (
        // Gelişin parıltısı: zemin bir an koyulaşıp söner (tek sefer).
        <motion.span
          aria-hidden="true"
          initial={{ opacity: 1 }}
          animate={{ opacity: 0 }}
          transition={{ duration: 1.4, ease: [0.23, 1, 0.32, 1], delay: 0.15 }}
          className="pointer-events-none absolute inset-0 bg-success/[0.16]"
        />
      )}
      <span
        className={cn(
          "relative grid size-7 shrink-0 place-items-center rounded-full",
          arrived ? "bg-success/15 text-success-ink" : "text-brand-ink",
        )}
      >
        <HugeiconsIcon
          icon={arrived ? CheckmarkCircle02Icon : via === "erp" ? ERP_ICON : AiChat02Icon}
          aria-hidden="true"
          strokeWidth={arrived ? 2.2 : 1.9}
          className="size-4"
        />
      </span>
      {/* Sayfa hep LTR; Arapça cümlenin noktalaması kendi yönünde dizilsin (`dir="auto"`). */}
      <div role="status" dir="auto" className="relative min-w-0 flex-1 py-1 text-left leading-snug">
        {arrived ? (
          <>
            {t("selfService.watch.arrived")}{" "}
            <span className="font-semibold text-foreground [overflow-wrap:anywhere]">{name}</span>
          </>
        ) : (
          t(
            failed
              ? "selfService.watch.failed"
              : via === "erp"
                ? "selfService.watch.pendingErp"
                : "selfService.watch.pending",
          )
        )}
        {failed && !arrived && <ErrorCause detail={failDetail} className="mt-1.5" />}
      </div>
      {arrived ? (
        <button type="button" onClick={() => onOpen(arrived)} className={cn("relative", OPEN)}>
          {t("selfService.watch.open")}
        </button>
      ) : (
        <button
          type="button"
          onClick={onRefresh}
          disabled={busy}
          aria-busy={busy || undefined}
          className={cn("relative", ACTION)}
        >
          <HugeiconsIcon
            icon={RefreshIcon}
            aria-hidden="true"
            className={cn("size-3.5", busy && "animate-spin motion-reduce:animate-none")}
          />
          {t("selfService.watch.refresh")}
        </button>
      )}
      <button
        type="button"
        onClick={onDismiss}
        aria-label={t("selfService.watch.dismiss")}
        className="relative grid size-8 shrink-0 place-items-center rounded-full text-muted-foreground transition hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 pointer-coarse:size-11"
      >
        <HugeiconsIcon icon={Cancel01Icon} aria-hidden="true" className="size-3.5" />
      </button>
    </motion.div>
  )
}
