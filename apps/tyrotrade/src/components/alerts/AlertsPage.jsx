import { useEffect, useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"
import { useMsal } from "@azure/msal-react"
import { HugeiconsIcon } from "@hugeicons/react"
import Alert02Icon from "@hugeicons/core-free-icons/Alert02Icon"
import ArrowUpRight01Icon from "@hugeicons/core-free-icons/ArrowUpRight01Icon"
import CheckmarkCircle02Icon from "@hugeicons/core-free-icons/CheckmarkCircle02Icon"
import HourglassIcon from "@hugeicons/core-free-icons/HourglassIcon"
import Mail01Icon from "@hugeicons/core-free-icons/Mail01Icon"
import Notification01Icon from "@hugeicons/core-free-icons/Notification01Icon"
import SquareLock02Icon from "@hugeicons/core-free-icons/SquareLock02Icon"
import TargetDollarIcon from "@hugeicons/core-free-icons/TargetDollarIcon"
import { useLocale } from "@/hooks/useLocale"
import { useAccess } from "@/hooks/useAccess"
import { canOpenRoute } from "@/access"
import { ALERTS } from "@/lib/alertsPolicy"
import {
  ownerHash,
  readAlertSnapshot,
  readSeen,
  markSeen,
  snapshotIsStale,
  sumOverrun,
} from "@/lib/alertsStore"
import { cn } from "@/lib/utils"
import { useOverspentLinks } from "./useOverspentLinks"
import { AlertRow } from "./AlertRow"
import { formatComputedAt } from "@/lib/alertsMail"
import { AlertsMailDialog } from "./AlertsMailDialog"

/**
 * ═══════════════════════════════════════════════════════════════════════
 *  BİLDİRİMLER (`/notifications`) — uyarıların kalıcı yeri
 * ═══════════════════════════════════════════════════════════════════════
 *
 * Pencere bir KESİNTİdir ve yükleme başına en fazla bir kez çıkar; burası
 * uyarının durduğu yer. Buraya gelen kişi pencereninkinden BAŞKA bir soru
 * soruyor: "ne kadar, kaç merkez, ne zamandan beri".
 *
 * ⚠️ **OKUNMUŞ UYARI SİLİNMEZ, SOLAR.** "Gördüm" ile "çözüldü" aynı şey
 * değil: bütçe aşımı pencere kapatıldıktan sonra da doğrudur.
 *
 * ⚠️ **BEŞ DURUM VE HİÇBİRİ ÖTEKİNE BENZEMEZ** — bu sayfanın en pahalı
 * hatası birini ötekinin yerine göstermek olurdu. Ayrım KELİMEYLE DEĞİL
 * ŞEKİLLE kurulur (çerçeve · glif · kaş): kesikli-mi-düz-mü bir bakışta
 * okunur, cümle okunmaz.
 *   yetkisiz   → KESİKLİ · kilit          sana kapalı
 *   henüz yok  → KESİKLİ · kum saati      ilk hesap birazdan
 *   hata       → DÜZ · kırmızı ünlem      kaş "SORAMADIK" + teknik ayrıntı
 *   bütçe yok  → DÜZ · kehribar hedef     kaş "KARŞILAŞTIRMA YAPILAMADI"
 *   temiz      → DÜZ · yeşil onay         tek gerçek CEVAP
 */

/**
 * Boş/uyarısız durum kartı. ⚠️ Modül kapsamında: bileşeni render SIRASINDA
 * tanımlamak her render'da yeni bir tip üretir, React ağacı söker.
 *
 * ⚠️ **SPINNER YOK.** `ArcSpinner` çıplak bir `motion.svg` + `repeat:
 * Infinity` ve kendi `prefers-reduced-motion` muhafızı yok; üstelik motor
 * SEKME BAŞINA BİR KEZ koşuyor, yani hiçbir şey koşmazken sonsuza dek
 * dönen bir çark "ölçülmemiş ilerlemede uydurma yüzde YOK" kuralının aynı
 * sınıftan ihlali olurdu. Statik kum saati + `tyrotrade:alerts` aboneliği
 * aynı işi dürüstçe yapar.
 */
function EmptyState({
  icon, tile, glyph, eyebrow, eyebrowClass, dashed,
  title, body, detail, detailLabel, locale, action,
}) {
  return (
    <div
      className={cn(
        "rounded-2xl px-5 py-10 text-center",
        dashed ? "border border-dashed border-[var(--plane-line)]" : cn("bg-[var(--plane-1)] ring-1", tile),
      )}
    >
      <span aria-hidden="true" className={cn("mx-auto grid size-10 place-items-center rounded-xl ring-1", glyph)}>
        <HugeiconsIcon icon={icon} className="size-5" strokeWidth={1.8} />
      </span>
      {eyebrow && (
        <p lang={locale} className={cn("mt-3 text-[0.625rem] font-bold uppercase tracking-[0.13em]", eyebrowClass)}>
          {eyebrow}
        </p>
      )}
      <p className={cn("text-[0.875rem] font-semibold text-foreground", eyebrow ? "mt-1" : "mt-3")}>{title}</p>
      {/* ⚠️ Gövde MÜREKKEPTE (`/[0.78]`), `muted-foreground` DEĞİL —
          "Uyarı şeritlerinin kuralı": ne olduğunu söyleyen metin ekranın en
          silik parçası olamaz. */}
      <p className="mx-auto mt-1 max-w-md text-[0.78125rem] leading-relaxed text-foreground/[0.78]">{body}</p>
      {action}
      {detail && (
        <details className="mt-3">
          {/* `<summary>` bir DOKUNMA HEDEFİdir. */}
          <summary className="mx-auto inline-flex min-h-8 w-fit cursor-pointer items-center px-2 text-[0.6875rem] text-foreground/[0.55] hover:text-foreground [@media(pointer:coarse)]:min-h-9">
            {detailLabel}
          </summary>
          <p className="mx-auto mt-1 max-w-lg break-words font-mono text-[0.6875rem] text-foreground/[0.55]">{detail}</p>
        </details>
      )}
    </div>
  )
}

/** Hüküm şeridinin tek hücresi — `StatTile`ın TİPOGRAFİSİ, kapsayıcısı değil. */
function Verdict({ label, locale, value, note, children }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-2 first:pt-0 last:pb-0 @[560px]/alerts:block @[560px]/alerts:px-4 @[560px]/alerts:py-0 @[560px]/alerts:first:pl-0 @[560px]/alerts:last:pr-0">
      <span
        lang={locale}
        className="text-[0.6875rem] font-semibold text-foreground/[0.55] @[560px]/alerts:block @[560px]/alerts:text-[0.625rem] @[560px]/alerts:font-bold @[560px]/alerts:uppercase @[560px]/alerts:tracking-[0.13em]"
      >
        {label}
      </span>
      <span className="min-w-0 text-right @[560px]/alerts:mt-1.5 @[560px]/alerts:block @[560px]/alerts:text-left">
        {value}
        {note && <span className="mt-1 block text-[0.65625rem] leading-[0.875rem] text-foreground/[0.45]">{note}</span>}
        {children}
      </span>
    </div>
  )
}

/**
 * Rakam. ⚠️ Para birimi YOK (istek üzerine — birim yüzey başına bir kez,
 * altyazıda); negatifse EKSİ İŞARET + `--pl-neg`.
 */
function Num({ value, locale, className }) {
  const text = new Intl.NumberFormat(locale || "tr", { maximumFractionDigits: 0 }).format(value)
  return <span className={cn("tabular-nums", value < 0 && "text-pl-neg", className)}>{text}</span>
}

const ACTION_CLASS =
  "mt-4 inline-flex items-center gap-1 rounded-lg bg-[var(--plane-0)] px-2.5 py-1.5 text-[0.75rem] font-medium text-brand ring-1 ring-[var(--plane-line)] transition hover:bg-[color-mix(in_oklab,var(--foreground)_4%,var(--plane-0))] [@media(pointer:coarse)]:min-h-9"

export function AlertsPage() {
  const { t, locale } = useLocale()
  const navigate = useNavigate()
  const access = useAccess()
  const { accounts } = useMsal()
  const identity = accounts?.[0]?.username ?? ""
  const [tick, force] = useState(0)
  // ⚠️ "Şimdi" RENDER'DA okunmaz (`react-hooks` saf-olmayan çağrı kuralı);
  // tembel başlatıcı deseni `AgentActivity`den. Sayfa açıkken saniyenin
  // ilerlemesi bu iki kararı değiştirmez: özet 6 saatte bayatlıyor, dönem
  // ayda bir değişiyor.
  const [nowMs] = useState(() => Date.now())

  const eligible = canOpenRoute(access, "fixed-costs")

  /**
   * ⚠️ **SAYFA `tyrotrade:alerts` OLAYINI DİNLEMEK ZORUNDA.** Bir tur
   * `snap` yalnız `useMemo(..., [identity])` idi: motor özeti yazdığında
   * sayfa hiç tazelenmiyor ve "ilk hesap birazdan" sahnesi, hesap bitmiş
   * olmasına rağmen ekranda kalıyordu. Bu abonelik aynı zamanda o sahnede
   * SPINNER OLMAMASININ ön koşulu — durum kendiliğinden çözülüyor.
   */
  useEffect(() => {
    const onUpdate = () => force((n) => n + 1)
    window.addEventListener("tyrotrade:alerts", onUpdate)
    window.addEventListener("storage", onUpdate)
    return () => {
      window.removeEventListener("tyrotrade:alerts", onUpdate)
      window.removeEventListener("storage", onUpdate)
    }
  }, [])

  const snap = useMemo(
    () => (ALERTS.enabled ? readAlertSnapshot(ownerHash(identity)) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [identity, tick],
  )
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const seen = useMemo(() => readSeen(), [tick])
  const [mailOpen, setMailOpen] = useState(false)
  const items = snap?.items ?? []
  const links = useOverspentLinks(items, snap?.period)
  const unread = items.filter((a) => !seen.has(a.fingerprint))
  const maxOverrun = items.length ? Math.max(...items.map((a) => a.overrunUsd || 0)) : 0
  const noBudgetCount = items.filter((a) => !(a.hasBudget ?? a.budgetUsd > 0)).length

  const monthLabel = snap?.period
    ? new Intl.DateTimeFormat(locale || "tr", { month: "long", year: "numeric" }).format(
        new Date(`${snap.period}-01T00:00:00`),
      )
    : ""

  // Bölüm başına bir düğme: Energy merkezinin uyarısı tyroEnergy'nin Sabit Giderler'ini açar.
  const openFixedCosts = links.map((l) => (
    <button key={l.section} type="button" onClick={() => navigate(l.path)} className={ACTION_CLASS}>
      {t(l.labelKey)}
      <HugeiconsIcon icon={ArrowUpRight01Icon} className="size-3.5" strokeWidth={2.2} />
    </button>
  ))

  /* ⚠️ ŞERİDİN KAPISI YAPISALDIR: aksi hâlde dört yanlış durumda birden
     "$0 toplam aşım" çizilir ve o, "aşım yok" diye okunur — bu sayfanın en
     pahalı hatası. Aynı kapı `items[0]` okuyan her şeyi de çalışma zamanı
     çökmesinden korur. */
  const showVerdict = snap?.status === "ok" && !snap?.budgetMissing && items.length > 0
  const stale = snap ? snapshotIsStale(snap, ALERTS.staleAfterMs, nowMs) : false
  const currentPeriod = (() => {
    const d = new Date(nowMs)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`
  })()
  // ⚠️ TEK TARİF: aynı damgayı postanın dipnotu da basıyor (`alertsMail.js`).
  const computedAt = formatComputedAt(snap?.at, locale)

  return (
    // ⚠️ Kök `@container/alerts` BİLDİRİR ve DOLGU TAŞIMAZ: bir eleman kendi
    // sorgusunun kapsayıcısı olamaz — kökün üstüne yazılan bir `@[560px]`
    // hiç eşleşmezdi. Dolgu çocuk sarmalayıcıda.
    <div className="@container/alerts h-full w-full overflow-y-auto overflow-x-hidden">
      <div className="fc-surface mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 pb-12 pt-5 @[560px]/alerts:px-6">
        <header className="flex min-w-0 items-center gap-2.5">
          {/* ⚠️ İkon kutusu HER DURUMDA NÖTR. Bir tur koşulsuz
              `bg-warning/12` idi: "Bütçesini aşan merkez yok" diyen temiz
              bir ayda ekranın tepesinde kehribar bir alarm duruyor ve
              altındaki mesajla çelişiyordu. Ayrıca kullanıcı bu sayfaya
              `NavUser`daki AYNI glifin satırından geliyor. */}
          <span
            aria-hidden="true"
            className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand/12 text-brand ring-1 ring-brand/20"
          >
            <HugeiconsIcon icon={Notification01Icon} className="size-4.5" strokeWidth={2} />
          </span>
          <span className="min-w-0">
            <h1 className="text-[1.25rem] font-semibold leading-tight tracking-[-0.015em]">{t("notif.title")}</h1>
            <p className="text-[0.78125rem] leading-snug text-foreground/[0.55]">{t("alerts.page.subtitle")}</p>
          </span>
        </header>

        {!eligible ? (
          <EmptyState
            dashed
            locale={locale}
            icon={SquareLock02Icon}
            glyph="bg-[var(--plane-1)] text-foreground/[0.45] ring-[var(--plane-line)]"
            title={t("alerts.empty.noAccess.title")}
            body={t("alerts.empty.noAccess.body")}
          />
        ) : !snap ? (
          <EmptyState
            dashed
            locale={locale}
            icon={HourglassIcon}
            glyph="bg-[var(--plane-1)] text-foreground/[0.45] ring-[var(--plane-line)]"
            title={t("alerts.empty.pending.title")}
            body={t("alerts.empty.pending.body")}
          />
        ) : snap.status === "error" ? (
          <EmptyState
            locale={locale}
            icon={Alert02Icon}
            tile="ring-pl-neg/20"
            glyph="bg-pl-neg/10 text-pl-neg ring-pl-neg/20"
            eyebrow={t("alerts.empty.error.eyebrow")}
            eyebrowClass="text-pl-neg"
            title={t("alerts.empty.error.title")}
            body={snap.errorKind === "permission" ? t("alerts.empty.error.permission") : t("alerts.empty.error.generic")}
            detail={snap.errorMessage}
            detailLabel={t("alerts.technicalDetail")}
          />
        ) : snap.budgetMissing ? (
          <EmptyState
            locale={locale}
            icon={TargetDollarIcon}
            tile="ring-warning/20"
            glyph="bg-warning/12 text-warning ring-warning/20"
            eyebrow={t("alerts.empty.noBudgetPlan.eyebrow")}
            eyebrowClass="text-warning"
            title={t("alerts.empty.noBudgetPlan.title")}
            body={t("alerts.empty.noBudgetPlan.body").replace("{month}", monthLabel)}
            action={openFixedCosts}
          />
        ) : items.length === 0 ? (
          <EmptyState
            locale={locale}
            icon={CheckmarkCircle02Icon}
            tile="ring-[var(--plane-line)]"
            glyph="bg-pl-pos/10 text-pl-pos ring-pl-pos/15"
            title={t("alerts.empty.clear.title")}
            body={t("alerts.empty.clear.body").replace("{month}", monthLabel)}
            action={openFixedCosts}
          />
        ) : (
          <>
            {showVerdict && (
              <div className="grid gap-x-4 divide-y divide-[var(--plane-line-soft)] rounded-2xl bg-brand/[0.05] px-5 py-4 ring-1 ring-brand/15 @[560px]/alerts:grid-cols-3 @[560px]/alerts:divide-x @[560px]/alerts:divide-y-0">
                {/* ⚠️ `alerts.total.note` ZORUNLU: Sabit Giderler'in Fark
                    KPI'ı TÜM merkezleri toplar (bütçesinin altında kalanlar
                    dahil) ve genelde POZİTİFtir. İki rakam da "fark" diye
                    anılırsa kullanıcı çelişen iki rapora bakar — bu, ADI
                    FARKLI ikinci bir büyüklüktür. */}
                <Verdict
                  locale={locale}
                  label={t("alerts.total.label")}
                  note={t("alerts.total.note")}
                  value={
                    /* ⚠️ Toplam da FARKtır: satırlarla aynı işaret ve aynı
                       renk. Pozitif bir "toplam aşım" basmak, satırlarda
                       eksi gösterdiğimiz şeyi özet satırında artı
                       göstermek olurdu. */
                    <Num
                      value={-sumOverrun(items)}
                      locale={locale}
                      className="text-[1.375rem] font-semibold leading-none tracking-tight"
                    />
                  }
                />
                <Verdict
                  locale={locale}
                  label={t("alerts.count.label")}
                  note={
                    noBudgetCount > 0 && noBudgetCount < items.length
                      ? t("alerts.count.split")
                          .replace("{a}", String(items.length - noBudgetCount))
                          .replace("{b}", String(noBudgetCount))
                      : null
                  }
                  value={
                    <span className="text-[1.375rem] font-bold leading-none tracking-tight tabular-nums text-foreground">
                      {items.length}
                    </span>
                  }
                />
                {/* ⚠️ `alerts.computedAt` ZORUNLU: `snap.at` bugüne kadar
                    yazılıyor ama hiçbir yerde çizilmiyordu ve özet 6 SAAT
                    taze sayılıyor. Ekrandaki rakamın YAŞI bir karar
                    girdisidir. Bayatlık RENKLE değil KELİMEYLE söylenir. */}
                <Verdict
                  locale={locale}
                  label={t("alerts.period.label")}
                  note={(stale ? t("alerts.computedAt.stale") : t("alerts.computedAt")).replace("{ts}", computedAt)}
                  value={<span className="text-[0.78125rem] font-semibold text-foreground">{monthLabel}</span>}
                >
                  {openFixedCosts}
                </Verdict>
              </div>
            )}

            {/* Liste başlığı — /security'nin ölçülmüş kuralı: başlık, satır
                sonundaki rakamın NEYİ saydığını ve listenin NEYE göre
                sıralandığını söylemek zorunda. YAPIŞKAN DEĞİL: telefonda
                kalıcı 36px yer yer ve geri alınamayan "okundu say"ı
                kullanıcının peşinde dolaştırırdı. */}
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 px-0.5">
              <span className="text-[0.6875rem] text-foreground/[0.45]">
                {t("alerts.list.count").replace("{n}", String(items.length))}
                {unread.length > 0 && ` · ${t("alerts.list.new").replace("{k}", String(unread.length))}`}
                {items.length > 1 && ` · ${t("alerts.list.sort")}`}
              </span>
              <span className="flex shrink-0 items-center gap-2">
                {/* ⚠️ **POSTAYI BİR İNSAN GÖNDERİR.** Düğme yüzey
                    düzeyinde ve TEK kopya — satır başına bir gönder düğmesi,
                    satıra özel olmayan bir şey vaat ederdi (aynı gerekçeyle
                    "Sabit Giderler'de aç" da satırdan çıkarılmıştı).
                    Otomatik gönderim tarayıcıdan YAPILAMAZ; sebepleri
                    `src/lib/alertsMail.js` başında ölçümleriyle yazılı. */}
                <button
                  type="button"
                  onClick={() => setMailOpen(true)}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[var(--plane-1)] px-2.5 py-1.5 text-[0.75rem] font-medium ring-1 ring-[var(--plane-line)] transition hover:bg-[var(--plane-2)] [@media(pointer:coarse)]:min-h-9"
                >
                  <HugeiconsIcon icon={Mail01Icon} className="size-3.5" strokeWidth={1.9} />
                  {t("alerts.mail.button")}
                </button>
                {unread.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      markSeen(unread.map((a) => a.fingerprint))
                      force((n) => n + 1)
                    }}
                    className="shrink-0 rounded-lg bg-[var(--plane-1)] px-2.5 py-1.5 text-[0.75rem] font-medium ring-1 ring-[var(--plane-line)] transition hover:bg-[var(--plane-2)] [@media(pointer:coarse)]:min-h-9"
                  >
                    {t("notif.markAllRead")}
                  </button>
                )}
              </span>
            </div>

            {/* ⚠️ GRUPLAMA YOK, SIRALAMA DEĞİŞTİRİLMEZ. Sayfanın okuyucuya
                verdiği tek söz: üstteki satır en pahalı olandır. */}
            {/* ⚠️ KART DEĞİL LİSTE (istek üzerine): satırlarda zemin, halka
                ve gölge yok — yalnız ince ayırıcı. Okundu/okunmadı ayrımını
                MÜREKKEP ve okunmadı noktası taşıyor (bkz. AlertRow). */}
            <ul className="divide-y divide-[var(--plane-line-soft)] border-y border-[var(--plane-line-soft)]">
              {items.map((a) => {
                const read = seen.has(a.fingerprint)
                return (
                  /* ⚠️ SATIRDA ZEMİN YOK (istek üzerine): kart, halka ve
                     gölge kalktı, satırlar ince ayırıcıyla ayrılıyor.
                     Okundu/okunmadı ayrımını MÜREKKEP ve okunmadı noktası
                     taşıyor (bkz. AlertRow) — `opacity` de kullanılmıyor,
                     çünkü manşet rakam SOLMAMALI: büyüklüğe göre sıralı bir
                     defterde iki satırın rakamı farklı opaklıktaysa
                     karşılaştırma biter. */
                  <li key={a.fingerprint}>
                    <AlertRow alert={a} read={read} scaleMax={items.length > 1 ? maxOverrun : undefined} />
                  </li>
                )
              })}
            </ul>

            {/* Kutu listenin KARDEŞİ: içine konsaydı bir satırın açılıp
                kapanmasıyla birlikte sökülürdü. */}
            <AlertsMailDialog
              open={mailOpen}
              onClose={() => setMailOpen(false)}
              items={items}
              period={snap.period}
              at={snap.at}
            />

            {/* ⚠️ KALICI METİN, İNFOTİP DEĞİL: bu cümleler ekrandaki
                rakamları niteleyen tek şey ve balon dokunmatikte hiç
                açılmaz. */}
            <p className="text-[0.6875rem] leading-relaxed text-foreground/[0.55]">
              {t("alerts.note.formula")}
              {" · "}
              {t("alerts.note.floor").replace(
                "{min}",
                new Intl.NumberFormat(locale || "tr").format(ALERTS.minAbsUsd),
              )}
              {items.length > 1 && ` · ${t("alerts.bar.legend")}`}
              {/* ⚠️ ZORUNLU: `alertMonthRange` ayın ilk 7 gününde GEÇEN ayı
                  değerlendiriyor, Sabit Giderler ise içinde bulunulan ayla
                  açılıyor. 3 Eylül'de uyarı "Ağustos" der, düğmeye basan
                  kullanıcı Eylül'ü görür. */}
              {snap.period !== currentPeriod &&
                ` · ${t("alerts.note.periodMismatch").replaceAll("{month}", monthLabel)}`}
            </p>
          </>
        )}

        <p className="text-[0.71875rem] leading-relaxed text-foreground/[0.45]">{t("alerts.page.scopeNote")}</p>
      </div>
    </div>
  )
}
