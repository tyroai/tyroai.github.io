import "@/lib/i18n/tour"
import { lazy, Suspense, useMemo, useRef } from "react"
import { useSearchParams } from "react-router-dom"
import { useLocale } from "@/hooks/useLocale"
import { useMe } from "@/hooks/useMe"
import { useMailMessages } from "@/hooks/useMailMessages"
import { useFeedFresh } from "@/hooks/useFeedUnread"
import { usePageAccess } from "@/hooks/usePageAccess"
import { useFocusTasks } from "@/hooks/useFocusTasks"
import { useMyCelebration } from "@/hooks/useMyCelebration"
import { useIsAppAdmin } from "@/hooks/useAuthorizations"
import { useWeather } from "@/hooks/useWeather"
import { previewCelebration, sceneFor } from "@/lib/myCelebration"
import { OverlayScrollbar } from "@/components/common/OverlayScrollbar"
import { PageShell } from "@/components/layout/PageShell"
import { useBoardCalendar, useMeetingLoad } from "@/features/widgets/useBoardCalendar"
import { useBoardBriefCta } from "@/features/widgets/useBoardData"
import { AppsSection } from "./AppsSection"
import { Tour } from "@/components/tour/Tour"
import { useBoardEditing } from "@/lib/boardEdit"
import { useMinuteNow } from "./useMinuteNow"
import { useWelcome } from "./welcome/useWelcome"
import { WelcomeLazy } from "./welcome/WelcomeLazy"
// Sayfanın kabı (`ms-home`), yükleme iskeleti (`scn-pending`) ve karşılama çekmecesinin selamlama
// sınıfları.
import "./homeGreeting.css"

/**
 * ═══════════════════════════════════════════════════════════════════════
 *  Anasayfa (`/myspace`) — kişinin çalışma alanı
 * ═══════════════════════════════════════════════════════════════════════
 *
 * ⚠️ **KAPI BU DOSYADA DEĞİL, ROTADA** (`App.jsx` › `access.myspace`,
 * kural `lib/pageAccess.js`). Kapıda kalan kişiye bu parça hiç inmiyor.
 *
 * ⚠️ **GÖRÜNÜR SAYFA BAŞLIĞI YOK.** Sayfanın adı sidebar'da ve header'da zaten
 * yazıyor; karşılama bloğu sayfanın gerçek başı. Başlık `sr-only` bir `<h1>`
 * olarak YERİNDE — ekran okuyucu ve belge ana hatları için (Keşfet'in aynı
 * kararı).
 *
 * ── DÜZEN: KADRAN ─────────────────────────────────────────────────────
 *
 * Anasayfa'nın tek düzeni Kadran (`kadran/KadranHome`: selamlama, sahne şeridi, sahne başına
 * pano; `docs/features/anasayfa-kadran.md`). Altında Uygulamalar ve alt bilgi. Eski düzenler
 * (Sahneler'in ayrı panosu, Yedek ve sabit düzen) kaldırıldı.
 *
 * ⚠️ **KUTU `max-w-[96rem]`.** Daha dar bir tavan (`max-w-6xl`) geniş ekranda
 * içeriği ortaya iter: 1728px'te sidebar ile ilk öğe arasında ~180px boş
 * kalırdı. Geniş kutuda ray içeriğin üstüne binmesin diye bu sayfa kendi
 * oluğunu taşıyor: `.myspace-gutter`, çentik varken HER genişlikte.
 *
 * ⚠️ **DÜZEN GÖRÜNTÜ ALANIYLA DEĞİL KAPSAYICIYLA.** Sohbet rıhtımı `<main>`in
 * kardeşi ve sayfayı daraltıyor; `lg:` o hâlde hâlâ "geniş" sanıp iki kolonu
 * ezerdi (Keşfet'in kuralı). Kapsayıcı OLUĞUN İÇİNDE: karar gerçekten
 * kullanılabilen genişliğe göre verilsin.
 */
/**
 * Parça inene dek sahnelerin iskeleti (şerit + ilk sıra): boş ya da eski görünümlü bir sayfa
 * (büyük selamlama) bir an görünüp sahneye atlamasın. `data-board-pending` selamlamayı da kaşa
 * indirir (`homeGreeting.css`).
 */
function ScenesFallback() {
  return (
    <div data-board-pending="" aria-hidden="true" className="scn-pending">
      <span className="scn-pending-strip ms-skeleton" />
      <span className="scn-pending-row">
        <span className="ms-skeleton" />
        <span className="ms-skeleton" />
        <span className="ms-skeleton" />
      </span>
    </div>
  )
}
// Kadran (Anasayfa'nın tek düzeni): parça inene dek sahnelerin iskeleti.
const LazyKadran = lazy(() => import("./kadran/KadranHome"))
function KadranBoard(props) {
  return (
    <Suspense fallback={<ScenesFallback />}>
      <LazyKadran {...props} />
    </Suspense>
  )
}
export function MySpacePage({ onOpenChat, onNewChat }) {
  const { t } = useLocale()
  const me = useMe()
  const editing = useBoardEditing()
  // Keşfet'in KENDİ kapısı: iki sayfanın kitlesi bugün aynı ama ayrı
  // şalterler — biri herkese açıldığında öteki kapalı kalabilir ve o hâlde
  // buradaki sayı ve bağlantı, açılamayan bir sayfayı vaat ederdi.
  const pageAccess = usePageAccess()
  const feedOpen = pageAccess.feed

  // ── SENİN GÜNÜN — kişinin kendi doğum günü / iş yıl dönümü: tebrik sayfanın
  // SELAMLAMASINDA, hava kartının ön yüzü o güne ait, özet balonunun başında AYRI
  // bir teşekkür bloğu ve yardım kartında kutlama sahnesi. Kaynak ve kurallar `lib/myCelebration.js`te.
  // ⚠️ ÖNİZLEME `?celebrate=birthday|anniversary|both` YALNIZ DEV'de ya da
  // yönetici grubunda (kesin `=== true`): tasarımı kendi gününü beklemeden
  // görmek için; başkasına bir "senin günün" göstermez.
  const realCelebration = useMyCelebration()
  const [params, setParams] = useSearchParams()
  // Telefonda oturumun ilk ziyaretinde yukarıdan inen karşılama (`welcome/`); tur onu bekler.
  const welcome = useWelcome(params)
  const isAppAdmin = useIsAppAdmin() === true
  const canPreview = import.meta.env.DEV || isAppAdmin
  const previewKey = canPreview ? params.get("celebrate") : null
  const preview = useMemo(() => previewCelebration(previewKey), [previewKey])
  const celebration = preview ?? realCelebration
  const scene = useMemo(() => sceneFor(celebration), [celebration])
  // Hava: Kadran'ın selamlaması ve karşılama çekmecesi okur.
  const weather = useWeather()

  // "Şimdi" state'te ve dakika sınırında ilerliyor: render içinde `Date.now()`
  // saf değil ve bir kez dondurmak kalan toplantı sayısını bayatlatırdı.
  const now = useMinuteNow()

  // ⚠️ Aralık ve kişi listesi ÇENTİKLE BİREBİR AYNI — önbellek anahtarı ortak,
  // yani bu sayfa takvim için Graph'a İKİNCİ kez gitmiyor.
  const { cal, rangeStart, rangeEnd } = useBoardCalendar()
  // Header ve çentikle AYNI anahtar (`12`).
  const mail = useMailMessages(12)
  // Sidebar rozetinin AYNI sorgusu: sayı + en yeni üç duyuru (özetin ipucu).
  const feedFresh = useFeedFresh()
  // Bugünün odağı: Microsoft To Do varsa o, yoksa bu tarayıcı (`useFocusTasks`).
  const focus = useFocusTasks()

  // Özetin sorulacağı asistan = sohbetin AÇACAĞI asistan (dashboard'un kuralı).
  const briefCta = useBoardBriefCta()

  const load = useMeetingLoad(cal.events, now, rangeStart, rangeEnd)

  const helpRef = useRef(null)

  const firstName = (me.name || "").split(" ")[0]
  // Kendi kaydırma çubuğumuz bu kaydırıcıyı izliyor (`OverlayScrollbar`).
  const scrollRef = useRef(null)

  return (
    // ⚠️ Sarmalayıcı `relative` ve KAYMIYOR: çubuk kaydırıcının kardeşi, yoksa
    // içerikle birlikte kayıp giderdi. Yerli çubuk `ms-scroll` ile gizli
    // (yalnız ince işaretçide) — gerekçe `OverlayScrollbar`da: tam boy koşup
    // çentiğin arkasından geçerdi.
    <div className="relative flex min-h-0 flex-1 flex-col">
      <div
        ref={scrollRef}
        data-myspace-scroll
        className="ms-scroll flex min-h-0 flex-1 flex-col overflow-y-auto"
      >
        <PageShell className="pb-16">
          <div className="ms-home @container/myspace">
            {/* Görünür başlık YOK (gerekçe dosya başında); belgenin ana başlığı
                ekran okuyucu için yerinde. */}
            <h1 className="sr-only">{t("nav.myspace")}</h1>

            {/* Kadran: selamlama, sahne şeridi ve panolar (`kadran/KadranHome`). */}
            <KadranBoard
              env={{
                weather,
                now,
                firstName,
                celebration,
                ctx: { cal, mail, focus, feedFresh, now, pageAccess },
                rangeStart,
                rangeEnd,
                briefCta,
                onNewChat,
                load,
                helpRef,
                scene,
                greeted: true,
              }}
            />

            {/* ── Ayraç: çalışma alanı · uygulamalar ───────────────────── */}
            <div aria-hidden="true" className="mt-8 @[34rem]/myspace:mt-12 lg:mt-14" />

            <AppsSection
              onOpenChat={onOpenChat}
              feedOpen={feedOpen}
              className="mt-6 @[34rem]/myspace:mt-10 lg:mt-12"
            />

            <footer className="mt-10 @[34rem]/myspace:mt-16 flex flex-wrap items-center justify-between gap-2 text-[0.6875rem] text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden="true" className="text-brand">
                  ✦
                </span>
                {t("myspace.footer")}
              </span>
              <span className="inline-flex flex-wrap items-center gap-x-3 gap-y-1">
                {/* Sayfanın turunu yeniden açar (`components/tour` › `?tour=1`). */}
                <button
                  type="button"
                  onClick={() =>
                    setParams((p) => {
                      const next = new URLSearchParams(p)
                      next.set("tour", "1")
                      return next
                    })
                  }
                  className="relative rounded underline-offset-2 outline-none transition-colors pointer-coarse:after:absolute pointer-coarse:after:-inset-x-1 pointer-coarse:after:-inset-y-3.5 hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-brand/30"
                >
                  {t("tour.replay")}
                </button>
                {/* Sayfanın adı SÖZLÜKTEN; "tyro" wordmark, çevrilmez. */}
                <span>
                  {t("nav.myspace")} ·{" "}
                  <strong className="font-semibold text-foreground/80">tyro</strong>
                </span>
              </span>
            </footer>
          </div>
        </PageShell>
      </div>
      <OverlayScrollbar targetRef={scrollRef} avoidNotch />
      {welcome.open && (
        <WelcomeLazy
          onClose={welcome.close}
          briefCtx={{ cal, mail, focus, feedFresh, now, pageAccess }}
          onNewChat={onNewChat}
          firstName={firstName}
          celebration={celebration}
          weather={weather}
          cal={cal}
          focus={focus}
          rangeStart={rangeStart}
          rangeEnd={rangeEnd}
          now={now}
        />
      )}
      <Tour id="home" page when={!welcome.open} />
      {/* Düzenleme kipi ilk kez açılınca kısa tur. */}
      <Tour id="home-edit" when={editing} />
    </div>
  )
}
