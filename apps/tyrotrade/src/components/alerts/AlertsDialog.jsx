import { useEffect, useMemo, useRef, useState } from "react"
import { useLocation, useNavigate } from "react-router-dom"
import { useMsal } from "@azure/msal-react"
import { HugeiconsIcon } from "@hugeicons/react"
import Alert02Icon from "@hugeicons/core-free-icons/Alert02Icon"
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon"
import ArrowUpRight01Icon from "@hugeicons/core-free-icons/ArrowUpRight01Icon"
import { useLocale } from "@/hooks/useLocale"
import { hasPendingAsk } from "@/lib/chatBus"
import { isFixedCostsPath } from "@/lib/fixedCostsLink"
import { ALERTS, ruleNotifies } from "@/lib/alertsPolicy"
import { ownerHash, readAlertSnapshot, unseenItems, markSeen } from "@/lib/alertsStore"
import {
  claimStartupModal,
  declareStartupCandidate,
  releaseStartupModal,
  SLOT_FREED,
} from "@/lib/startupModal"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { AlertsPanelRow } from "./AlertsPanelRow"
import { AlertsSummary } from "./AlertsSummary"
import { alertsScale } from "./alertsScale"
import { useOverspentLinks } from "./useOverspentLinks"
import "./alerts.css"

/**
 * ═══════════════════════════════════════════════════════════════════════
 *  UYARI PENCERESİ — girişte, ağ beklemeden, yükleme başına en fazla bir
 * ═══════════════════════════════════════════════════════════════════════
 *
 * ⚠️ **KARAR DİSKTEKİ ÖZETTEN, SENKRON.** Uyarının verisi ~10-20 sn'lik
 * bir taramadan geliyor; pencere onu bekleseydi kullanıcı girişten
 * saniyeler SONRA kesilirdi. Motor arka planda tarar, özeti yazar.
 *
 * ⚠️ **GEÇ GELEN SONUÇ DA GÖSTERİLİR** (`tyrotrade:alerts` / `SLOT_FREED`),
 * yalnız `showAfterLoadMs` içindeyse. "Bir sonraki açılışa bırak" kararı
 * sahada ÇALIŞMADI: kullanıcı üç kez giriş yaptı, üçünde de göremedi.
 *
 * ⚠️ **KAPATMAK "GÖRDÜM" DEMEKTİR, "ÇÖZÜLDÜ" DEĞİL.** Uyarı sayfada
 * DURMAYA devam eder.
 *
 * ⚠️ **PARK EDİLMİŞ SORU VARSA AÇILMAZ** — kullanıcı bir hücreden
 * "TYRO'ya sor" ile geldiyse belirli bir iş yapmaya gelmiştir.
 */

/**
 * Pencerenin TEK durum objesini kuran SAF yardımcı.
 *
 * ⚠️ **İKİ YOL DA BUNU ÇAĞIRIR** (ilk `useMemo` ve geç-gelen efekt). Ayrı
 * kurulsalardı geç gelen yolda `total` 0'a, `+N` eksiye düşerdi — bugünkü
 * yalandan beteri.
 *
 * ⚠️ **MANŞET RAKAM ÖZETİN TAMAMINI SAYAR, GÖRÜLMEMİŞLERİ DEĞİL.** Bir tur
 * başlık `unseenItems().length` diyordu: 5 aşımın 2'si görülmüşse pencere
 * "3" der, sayfa 5 listeler, alt şeritteki `+N` "0" yazardı — aynı ekranda
 * üç ayrı rakam.
 */
function buildShown(identity) {
  if (!ALERTS.enabled || !ruleNotifies("fixed-costs-overspend")) return null
  const snap = readAlertSnapshot(ownerHash(identity))
  const fresh = unseenItems(snap)
  if (!fresh.length) return null
  return {
    fresh,
    items: fresh.slice(0, ALERTS.maxInModal),
    all: snap.items,
    at: snap.at,
    total: snap.items.length,
    newCount: fresh.length,
    period: snap.period,
  }
}

export function AlertsDialog() {
  const { t, locale } = useLocale()
  const navigate = useNavigate()
  const { accounts } = useMsal()
  const identity = accounts?.[0]?.username ?? ""
  const [shown, setShown] = useState(null)
  // ⚠️ Ref RENDER'DA yazılmaz (`react-hooks` kuralı) — efektte eşitlenir.
  // Yarış zararsız: ikinci gösterimi `claimStartupModal` zaten reddeder.
  const shownRef = useRef(false)
  // Açılışta odak pencerenin kendisine: çarpı ya da düğme odak halkasıyla açılmasın (dokunmatikte
  // klavye yok); Tab yine düğmelere gider, Esc kapatır.
  const rootRef = useRef(null)
  // Sabit Giderler'de açılmaz (kullanıcı zaten o sayfada); çıkınca `showAfterLoadMs` içindeyse gösterilir.
  const onFixedCosts = isFixedCostsPath(useLocation().pathname)
  const onFixedCostsRef = useRef(onFixedCosts)
  const deferredRef = useRef(false)
  const handledRef = useRef(false)

  const initial = useMemo(() => buildShown(identity), [identity])

  // ⚠️ RENDER FAZINDA bildirilir (efektte değil): Yenilikler penceresinin
  // efekti bunu her durumda görsün diye — bkz. startupModal.js.
  declareStartupCandidate("alerts", Boolean(initial) && !hasPendingAsk() && !onFixedCosts)

  useEffect(() => {
    shownRef.current = Boolean(shown)
  }, [shown])

  useEffect(() => {
    onFixedCostsRef.current = onFixedCosts
  }, [onFixedCosts])

  useEffect(() => {
    if (!initial || handledRef.current) return
    if (onFixedCosts) {
      deferredRef.current = true
      return
    }
    // Sayfadan çok sonra çıkan kullanıcının önüne pencere düşmesin.
    if (deferredRef.current && performance.now() > ALERTS.showAfterLoadMs) return
    if (hasPendingAsk()) return
    // ⚠️ Slot talebi gösterme kararının HEMEN ÖNÜNDE: kaybeden hiçbir şey
    // yazmamalı (bkz. startupModal.js).
    if (!claimStartupModal("alerts")) return
    handledRef.current = true
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setShown(initial)
    // ⚠️ GÖRÜLMEMİŞLERİN TAMAMI işaretlenir, yalnız çizilen üçü değil:
    // tavan 3 iken kalanları işaretlememek, 21 uyarısı olan kullanıcıyı
    // yedi girişte yedi kez kesmek olurdu — pencereyi refleksle kapatmayı
    // öğreten tam olarak o. Kalan sayısı alt şeritte (`+N`) ve manşette
    // yazılı, kayıtlar sayfada duruyor.
    markSeen(initial.fresh.map((a) => a.fingerprint))
  }, [initial, onFixedCosts])

  /**
   * ⚠️ **GEÇ GELEN SONUÇ DA PENCEREYE ÇEVRİLİR.** Motor özeti yazınca
   * (`tyrotrade:alerts`) ya da açık pencere kapanıp slot boşalınca
   * (`SLOT_FREED`) yeniden bakılır. Süre sınırı ŞART: `performance.now()`
   * sayfa yüklemesinden bu yana geçen süredir; sınırsız bırakılsaydı
   * öğleden sonra çalışan kullanıcının önüne modal düşerdi.
   */
  useEffect(() => {
    if (!ALERTS.enabled || !ruleNotifies("fixed-costs-overspend")) return undefined
    const tryLate = () => {
      if (shownRef.current || onFixedCostsRef.current) return
      if (performance.now() > ALERTS.showAfterLoadMs) return
      if (hasPendingAsk()) return
      const late = buildShown(identity)
      if (!late) return
      if (!claimStartupModal("alerts")) return
      handledRef.current = true
      setShown(late)
      markSeen(late.fresh.map((a) => a.fingerprint))
    }
    window.addEventListener("tyrotrade:alerts", tryLate)
    window.addEventListener(SLOT_FREED, tryLate)
    return () => {
      window.removeEventListener("tyrotrade:alerts", tryLate)
      window.removeEventListener(SLOT_FREED, tryLate)
    }
  }, [identity])

  // Energy merkezinin uyarısı tyroEnergy'ye gider; karışık listede iki bağlantı (`overspentLinks`).
  const links = useOverspentLinks(shown?.all ?? [], shown?.period)

  if (!shown) return null

  const { items, all, at, total, period } = shown
  const rest = total - items.length
  const close = () => {
    setShown(null)
    releaseStartupModal()
  }
  const go = (to) => {
    close()
    navigate(to)
  }
  const monthLabel = new Intl.DateTimeFormat(locale || "tr", { month: "long", year: "numeric" })
    .format(new Date(`${period}-01T00:00:00`))
  const scale = alertsScale(all)
  const num = new Intl.NumberFormat(locale || "tr", { maximumFractionDigits: 0 })
  return (
    <Dialog open onOpenChange={close}>
      {/* Bildirim panelinin dili: başlık, özet kutusu, panelin satırı, sade alt şerit (alerts.css). */}
      <DialogContent
        showCloseButton={false}
        size="lg"
        className="gap-0 overflow-hidden p-0"
        onOpenAutoFocus={(e) => {
          e.preventDefault()
          rootRef.current?.focus()
        }}
      >
        <div className="al" ref={rootRef} tabIndex={-1}>
          <div className="al-dhead al-shead">
            <span className="ic" aria-hidden="true">
              <HugeiconsIcon icon={Alert02Icon} strokeWidth={1.8} />
            </span>
            <div className="al-sp">
              <DialogTitle asChild>
                <h2>
                  <span>{t("alerts.dialog.heading")}</span>
                  <span className="al-count al-num">{total}</span>
                </h2>
              </DialogTitle>
              <DialogDescription asChild>
                {/* "5 merkez" ile 3 satırlık liste arasındaki fark açıklamasız kalmasın. */}
                <p>
                  {monthLabel}
                  {rest > 0 && ` · ${t("alerts.dialog.newCount").replace("{k}", String(items.length))}`}
                </p>
              </DialogDescription>
            </div>
            <button type="button" className="al-x" aria-label={t("sheet.close")} onClick={close}>
              <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} />
            </button>
          </div>

          {/* Toplam, merkez ve bütçesiz sayısı özetin TAMAMINDAN (panelle aynı); satırlar en büyük üç. */}
          <AlertsSummary items={all} at={at} onOpenSource={links[0] ? () => go(links[0].path) : undefined} />
          <ul className="al-rows">
            {items.map((a) => (
              <li key={a.fingerprint}>
                <AlertsPanelRow alert={a} scale={scale} />
              </li>
            ))}
          </ul>
          {items.length > 1 && (
            <p className="al-scale" data-plain="">
              <span>0</span>
              <span>{t("alerts.row.scale", { max: num.format(scale) })}</span>
            </p>
          )}

          <div className="al-foot">
            <span className="al-note">{t("alerts.dialog.scopeNote")}</span>
            <span className="al-sp" />
            <button type="button" className="al-link" onClick={() => go("/notifications")}>
              {t("alerts.seeAll")}
              {/* Kalan kayıt sayısı; nötr hap (kademe değil). */}
              {rest > 0 && <span className="n al-num">+{rest}</span>}
            </button>
            {/* Bölüm düğmeleri tek grupta: sığmazsa birlikte alt satıra iner, sağda kalır. İkinci bölüm
                çerçeveli, ilk bölüm (Trade önce) ana düğme ve en sağda. */}
            {links.length > 0 && (
              <span className="al-acts">
                {links.slice(1).map((l) => (
                  <button key={l.section} type="button" className="al-ghost" onClick={() => go(l.path)}>
                    {t(l.labelKey)}
                    <HugeiconsIcon icon={ArrowUpRight01Icon} strokeWidth={2} />
                  </button>
                ))}
                <button type="button" className="al-primary" onClick={() => go(links[0].path)}>
                  {t(links[0].labelKey)}
                  <HugeiconsIcon icon={ArrowUpRight01Icon} strokeWidth={2} />
                </button>
              </span>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
