import { useEffect, useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"
import { HugeiconsIcon } from "@hugeicons/react"
import Alert02Icon from "@hugeicons/core-free-icons/Alert02Icon"
import CheckmarkCircle02Icon from "@hugeicons/core-free-icons/CheckmarkCircle02Icon"
import HourglassIcon from "@hugeicons/core-free-icons/HourglassIcon"
import SentIcon from "@hugeicons/core-free-icons/SentIcon"
import SquareLock02Icon from "@hugeicons/core-free-icons/SquareLock02Icon"
import TargetDollarIcon from "@hugeicons/core-free-icons/TargetDollarIcon"
import { AlertsPanelRow } from "@/components/alerts/AlertsPanelRow"
import { ownersOf, useCostCenterOwners } from "@/access/costCenterOwnersStore"
import { AlertsSummary } from "@/components/alerts/AlertsSummary"
import { alertsScale } from "@/components/alerts/alertsScale"
import { useOverspentLinks } from "@/components/alerts/useOverspentLinks"
import { fixedCostsBasePath } from "@/lib/fixedCostsLink"
import "@/components/alerts/alerts.css"
import { useAccess } from "@/hooks/useAccess"
import { canOpenRoute } from "@/access"
import { useLocale } from "@/hooks/useLocale"
import { ALERTS } from "@/lib/alertsPolicy"
import { markSeen, ownerHash, readAlertSnapshot, readSeen } from "@/lib/alertsStore"

/**
 * ═══════════════════════════════════════════════════════════════════════
 *  BİLDİRİM AÇILIR PANELİ — header'daki zilin içeriği
 * ═══════════════════════════════════════════════════════════════════════
 *
 * ⚠️ **DÖRDÜNCÜ YÜZEY DEĞİL, ÜÇÜNCÜNÜN KISA HÂLİ.** Kaynak aynı anlık
 * görüntü (`tyrotrade-alerts-v1`), satırı çizen bileşen aynı `AlertRow`,
 * boş durumların metinleri sayfanınkilerle AYNI anahtarlar. İkinci bir
 * satır tasarımı yazmak, aynı rakamı yazan iki yüzeyin zamanla ayrışması
 * demekti — bu depoda en pahalı hata sınıfı bu (bkz. "ALTI yüzey aynı
 * kolon kümesini yazar").
 *
 * ⚠️ **AlertRow DAR KİPTE ÇİZİLİR ve bu bedava geldi.** Bileşen kendi
 * `@container/alertrow` eşiğini taşıyor (420px); panel 368px olduğu için
 * ad · rakam · figür şeridi kendiliğinden alt alta diziliyor. Panel için
 * ayrı bir "kompakt satır" yazılmadı.
 *
 * ⚠️ **ÇUBUK ÇİZİLİR** (`scaleMax`): aşımın büyüklüğü satırda bir bakışta
 * okunsun diye. Payda sayfadakiyle aynı (özetin en büyük aşımı); girişteki
 * pencerede çubuk hâlâ yok.
 *
 * ⚠️ **SIRA ÖZETİN SIRASIDIR, "önce okunmamışlar" DEĞİL.** Sayfa aşım
 * tutarına göre büyükten küçüğe diziyor (`alerts.list.sort`) ve iki yüzey
 * aynı listeyi farklı sırada gösterirse kullanıcı hangisinin doğru
 * olduğunu soramaz. Okunmamışlık RENKLE ve NOKTAYLA anlatılıyor.
 */

/**
 * ⚠️ **SATIR TAVANI KALDIRILDI** (2026-09-17, istek üzerine: *"listede kaç
 * görüyorsak o kadar gönderebilelim"*). Panel bir tur ilk **5** satırı
 * çiziyordu (`MAX_ROWS`) ve gerekçesi "panel bir arşiv değil"di; postaya
 * hangi satırın gideceği SEÇİLEBİLİR olunca o tavan bir KAPIYA dönüştü —
 * görünmeyen satır işaretlenemiyor, yani yollanamıyordu da.
 *
 * ⚠️ **PENCERENİN `maxInModal`ı (3) HÂLÂ YERİNDE** ve bu ayrım bilinçli:
 * orası kullanıcının işini KESEN bir yüzey, burası kullanıcının kendi
 * açtığı bir liste. Panelin kendi kaydırıcısı ve yükseklik kapağı zaten
 * var (dört panelin ortak ölçü reçetesi), yani uzun liste paneli taşırmaz.
 *
 * ⚠️ **SANALLAŞTIRMA YOK ve gerekmiyor**: kapsam maliyet merkezi sayısıyla
 * sınırlı (bugün 21 kanonik merkez) ve `alerts.list` zaten `minAbsUsd` ile
 * eleniyor. Bütçe ağacında 444 satır ölçülmüştü; burası onun onda biri.
 */

/**
 * ⚠️ **POSTAYA HANGİ SATIRIN GİDECEĞİNİ KİŞİ SEÇER** (2026-09-17, istek
 * üzerine: *"maile hangi bildirim satırı gidecek, onu seçebilelim bu
 * kutuda"*). Her satırın solunda bir onay kutusu var ve HEPSİ İŞARETLİ
 * BAŞLIYOR — dokunmayan kişi eskisi gibi tüm listeyi yollar.
 *
 * ⚠️ **DIŞLANANLAR TUTULUR, SEÇİLENLER DEĞİL.** Motor özeti tazeleyip yeni
 * bir merkez eklediğinde o satır KENDİLİĞİNDEN işaretli gelir; "seçilenler"
 * listesi tutulsaydı yeni gelen satır sessizce dışarıda kalırdı.
 *
 * ⚠️ **PANEL GÖRDÜĞÜNÜ YOLLAR ve ARTIK HEPSİNİ GÖRÜYOR.** Satır tavanı
 * 2026-09-17'de kalktı (aşağıda), yani "görünen" ile "tümü" aynı küme:
 * postaya giden satırlar GÖRÜNEN ve İŞARETLİ olanlar, düğmenin adı da kaç
 * satır gittiğini yazıyor — sayı hiçbir durumda ekrandakini yalanlamıyor.
 *
 * ⚠️ **KUTULAR YALNIZ GÖNDERİLECEK BİR TABLO VARKEN ÇİZİLİR** (`canSendMail`).
 * Beş boş durumun hiçbirinde ve yetkisiz kişide tek piksel değişmiyor —
 * affordans yalnızca bir işe yaradığı yerde çizilir.
 */

function PanelState({ icon, tone = "muted", title, body }) {
  return (
    <div className="px-5 py-8 text-center">
      <span
        aria-hidden="true"
        className={
          tone === "warn"
            ? "mx-auto mb-2.5 grid size-9 place-items-center rounded-xl bg-warning/12 text-warning ring-1 ring-warning/20"
            : tone === "neg"
              ? "mx-auto mb-2.5 grid size-9 place-items-center rounded-xl bg-pl-neg/10 text-pl-neg ring-1 ring-pl-neg/20"
              : tone === "pos"
                ? "mx-auto mb-2.5 grid size-9 place-items-center rounded-xl bg-pl-pos/10 text-pl-pos ring-1 ring-pl-pos/20"
                : "mx-auto mb-2.5 grid size-9 place-items-center rounded-xl bg-[var(--plane-1)] text-foreground/[0.45] ring-1 ring-[var(--plane-line)]"
        }
      >
        <HugeiconsIcon icon={icon} className="size-4.5" strokeWidth={2} />
      </span>
      <p className="text-[0.8125rem] font-semibold leading-snug text-foreground">{title}</p>
      {body && (
        <p className="mx-auto mt-1 max-w-[17rem] text-[0.71875rem] leading-relaxed text-foreground/[0.55]">
          {body}
        </p>
      )}
    </div>
  )
}

export default function AlertsPanel({ identity, onClose, onSendMail }) {
  const { t, locale } = useLocale()
  const navigate = useNavigate()
  const access = useAccess()
  const owners = useCostCenterOwners()
  const [tick, force] = useState(0)

  /** Sayfayla AYNI abonelik: motor özeti tazeleyince panel açıkken de
   *  güncellensin. `storage` başka sekmeyi, özel olay aynı sekmeyi bildirir. */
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

  const eligible = canOpenRoute(access, "fixed-costs")
  const items = snap?.items ?? []
  const unread = items.filter((a) => !seen.has(a.fingerprint))
  const monthLabel = snap?.period
    ? new Intl.DateTimeFormat(locale || "tr", { month: "long", year: "numeric" }).format(
        new Date(`${snap.period}-01T00:00:00`),
      )
    : ""

  /** ⚠️ Düğme YALNIZ gönderilecek bir şey varken çizilir: beş boş durumun
   *  hiçbirinde tablo yok ve boş bir tabloyu postalamak anlamsız. */
  const canSendMail =
    Boolean(onSendMail) && eligible && snap?.status === "ok" && !snap?.budgetMissing && items.length > 0

  // Postaya GİRMEYECEK satırların parmak izleri. Bkz. dosyanın başındaki
  // "DIŞLANANLAR TUTULUR" kuralı — varsayılan her satırda İŞARETLİ.
  const [excluded, setExcluded] = useState(() => new Set())
  // Tavan YOK: listede görünen her satır işaretlenebilir ve yollanabilir.
  const shown = items
  const picked = shown.filter((a) => !excluded.has(a.fingerprint))
  // Çubukların ortak ölçeği: özetin en büyük aşımı (sayfayla aynı payda); tek kayıtta çubuk çizilmez.
  const scale = alertsScale(items)
  // Özetin kaynak bağlantısı merkezlerin bölümüne: yalnız Energy merkezi varsa tyroEnergy.
  const links = useOverspentLinks(items, snap?.period)
  // Düğmedeki sayı: seçili satırların tekil sorumluları (e-posta penceresinde "Kime" bunlarla dolu gelir).
  const ownerCount = new Set(picked.flatMap((a) => ownersOf(owners, a.subject).map((o) => o.upn))).size
  const toggle = (fp) =>
    setExcluded((prev) => {
      const next = new Set(prev)
      if (next.has(fp)) next.delete(fp)
      else next.add(fp)
      return next
    })

  const goPage = () => {
    onClose?.()
    navigate("/notifications")
  }

  return (
    <div className="al contents">
      <div className="al-head shrink-0">
        <h3>{t("notif.title")}</h3>
        {items.length > 0 && <span className="al-count al-num">{items.length}</span>}
        <span className="al-sp" />
        {unread.length > 0 && (
          <button type="button" className="al-textbtn" onClick={() => markSeen(unread.map((a) => a.fingerprint))}>
            {t("notif.markAllRead")}
          </button>
        )}
        {monthLabel && <span className="al-month">{monthLabel}</span>}
      </div>

      <div className="min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain [scrollbar-width:thin] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-foreground/15">
        {/* ⚠️ SIRA SAYFANIN SIRASI: yetkisiz → hesaplanmadı → SORAMADIK →
            bütçe yok → temiz. Beşi ayrı şeyler ve birini ötekinin yerine
            göstermek bu özelliğin en pahalı hatası olurdu. */}
        {!eligible ? (
          <PanelState
            icon={SquareLock02Icon}
            title={t("alerts.empty.noAccess.title")}
            body={t("alerts.empty.noAccess.body")}
          />
        ) : !snap ? (
          <PanelState
            icon={HourglassIcon}
            title={t("alerts.empty.pending.title")}
            body={t("alerts.empty.pending.body")}
          />
        ) : snap.status === "error" ? (
          <PanelState
            icon={Alert02Icon}
            tone="neg"
            title={t("alerts.empty.error.title")}
            body={
              snap.errorKind === "permission"
                ? t("alerts.empty.error.permission")
                : t("alerts.empty.error.generic")
            }
          />
        ) : snap.budgetMissing ? (
          <PanelState
            icon={TargetDollarIcon}
            tone="warn"
            title={t("alerts.empty.noBudgetPlan.title")}
            body={t("alerts.empty.noBudgetPlan.body").replace("{month}", monthLabel)}
          />
        ) : items.length === 0 ? (
          <PanelState
            icon={CheckmarkCircle02Icon}
            tone="pos"
            title={t("alerts.empty.clear.title")}
            body={t("alerts.empty.clear.body").replace("{month}", monthLabel)}
          />
        ) : (
          <>
            {/* Özet tek kutuda: toplam, merkez sayısı, hesabın yaşı; altında toplu seçim. */}
            <AlertsSummary
              items={items}
              at={snap?.at}
              onOpenSource={() => {
                onClose?.()
                navigate(fixedCostsBasePath(links[0]?.section))
              }}
              picked={picked.length}
              onPickAll={canSendMail ? (all) => setExcluded(all ? new Set() : new Set(items.map((a) => a.fingerprint))) : undefined}
            />
            <ul className="al-rows">
              {shown.map((a) => (
                <li key={a.fingerprint}>
                  <AlertsPanelRow
                    alert={a}
                    read={seen.has(a.fingerprint)}
                    scale={scale}
                    picked={!excluded.has(a.fingerprint)}
                    onPick={canSendMail ? () => toggle(a.fingerprint) : undefined}
                  />
                </li>
              ))}
            </ul>
            {items.length > 1 && (
              <p className="al-scale">
                <span>0</span>
                <span>{t("alerts.row.scale", { max: new Intl.NumberFormat(locale || "tr", { maximumFractionDigits: 0 }).format(scale) })}</span>
              </p>
            )}
          </>
        )}
      </div>

      <div className="al-foot shrink-0">
        <button type="button" className="al-link" onClick={goPage}>
          {t("notif.viewAll")}
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M9 6l6 6-6 6" />
          </svg>
        </button>
        <span className="al-sp" />
        {canSendMail && (
          <button
            type="button"
            className="al-primary"
            disabled={picked.length === 0}
            title={picked.length === 0 ? t("alerts.mail.pickNone") : t("alerts.mail.buttonCount", { n: picked.length })}
            onClick={() => {
              onClose?.()
              onSendMail({ items: picked, period: snap.period, at: snap.at })
            }}
          >
            <HugeiconsIcon icon={SentIcon} strokeWidth={1.8} />
            {t(ownerCount > 0 ? "alerts.mail.owners" : "alerts.mail.button")}
            <span className="n al-num">{ownerCount > 0 ? ownerCount : picked.length}</span>
          </button>
        )}
      </div>
    </div>
  )
}
