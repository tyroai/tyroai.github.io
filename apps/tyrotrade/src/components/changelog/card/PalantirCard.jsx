import { Suspense, lazy } from "react"
import { useMascotSettings } from "@/hooks/useOrbStyle"
import { usePalette } from "@/hooks/usePalette"
import { pick } from "../entryText"
import { counterText, formatCardDate } from "./pager"
import { TitleTooltip } from "./TitleTooltip"
import "./PalantirCard.css"

/**
 * ═══════════════════════════════════════════════════════════════════════
 *  PALANTIR (`palantir`) — kullanıcının verdiği Orbkit SHDR-02 kartı
 * ═══════════════════════════════════════════════════════════════════════
 *
 * Kaynak: `~/Documents/Codex/2026-09-13/ty/outputs/tyro-whats-new-orbkit 2`
 * (`WhatsNewCard.jsx` + `WhatsNewCard.css` — küresi kullanılmadı).
 * İstek (2026-09-15): *"şunu yeni bir whats new card olarak tasarla adı
 * palantir olsun, mümkün olduğu kadar aynısını yap."*
 *
 * ⚠️⚠️ **KÜRE UYGULAMANIN KENDİ MASKOTU.** Kart ilk turda Orbkit'in
 * SHDR-02 shader'ıyla, ikinci turda bizim yazdığımız bir WebGL shader'ıyla
 * çizildi; üçüncü turda ikisi de bırakıldı (istek: *"vazgeçtim, sen oraya
 * bizim orb maskotu koy"*). Kart artık `mascot/MascotOrb`u çiziyor.
 *
 * ⚠️ **BUNUN SONUCU: KARTTA HİÇ ÜÇÜNCÜ TARAF KOD KALMADI.** Orbkit'in
 * koşucusu (`orbkit-core.tsx`, MIT) ve XorDev'in shader'ı (`shdr-02.tsx`,
 * ticari kullanıma KAPALI) depodan SİLİNDİ; lisans sorusu tamamen kapandı.
 *
 * ⚠️ **MASKOT SVG, TUVAL DEĞİL — ÖLÇÜ DERDİ DE YOK.** Kök `<svg>`
 * `width:100%;height:auto` taşıyor, yani `cqw` ile doğal ölçekleniyor.
 * `ShaderOrb` döneminde bir `ResizeObserver` şarttı (bir JS sayısı `cqw` ile
 * ölçeklenemez — bu deponun ölçülmüş kuralı); burada `size` yalnız bir TAVAN,
 * gerçek boyu CSS veriyor.
 *
 * ⚠️ **PALET KİMLİĞİ GEÇİLİR, ÇÖZÜLMÜŞ RENK DEĞİL.** `MascotOrb` tembel
 * sınırın kendisi: rengi çözen tablo 21 KB'lık çiziciyi okuyor ve rengi burada
 * çözmek onu kartın grafiğine bağlardı (`MascotOrb.jsx`te ölçülmüş).
 *
 * ── UYARLANAN EKSEN SAYILIDIR: BOYUT VE RENK ───────────────────────────
 *
 * Kompozisyon, DOM sırası, sınıf adları, boşluklar, karusel jesti ve
 * kürenin kendi parametreleri (`alphaGain: 4.3`) kaynağın kendisi.
 * Ölçüler `--u` ile tek çarpandan, renkler uygulamanın tokenlarından —
 * gerekçeleri `PalantirCard.css`te satır satır yazılı.
 *
 * ── KAYNAKTAN BİLİNÇLİ ÜÇ SAPMA ────────────────────────────────────────
 *
 * 1. **TEMA DÜĞMESİ (`◐`) ÇIKARILDI.** Kaynak kart kendi içinde ikinci bir
 *    tema tutuyordu; bu uygulamada tema GLOBAL bir tercih ve ikinci bir
 *    kaynak "hangisi asıl" sorusunu doğurur (aynı karar Yenilikler rozeti
 *    ve bildirim sayacında da verildi). Kart `.dark`ı izliyor. Boşalan
 *    yuvaya SAYAÇ girdi (`01 / 03`): kart bir karusel ve kaynakta nerede
 *    olunduğunu söyleyen hiçbir şey yoktu.
 *
 * 2. **KAYNAĞIN KENDİ MİNİ DÜZENİ KULLANILMIYOR.** `data-minimized` altında
 *    60px'lik ikinci bir ızgara tanımlıyor; bu uygulamada mini kart TEK bir
 *    kompozisyondur (`MiniCard.jsx`) ve beş görünümün hiçbirini taklit
 *    etmez. İkincisini açmak aynı şeyin iki tasarımı olurdu. Kaynağın
 *    küçült DÜĞMESİ ise korundu ve uygulamanın bayrağına bağlandı — yani
 *    kart bu ailenin küçültülebilen üçüncü üyesi
 *    (`WHATS_NEW_MINIMIZABLE_STYLES`).
 *
 * 3. **AÇILIR "highlights" LİSTESİ ÇİZİLMİYOR.** Kaynağın kendi kuralı:
 *    *"onAction(update) routes in the parent app. Without it the CTA opens
 *    highlights."* Burada gerçek bir rota var (`entry.to`), yani CTA
 *    gezinir ve liste hiç açılmaz. Kayıtların maddeleri (`points`) zaten
 *    YALNIZ Yenilikler sayfasında gösterilir (deponun yazılı kuralı).
 *
 * ── VERİ EŞLEMESİ — kaynağın alanları kayda 1:1 oturuyor ───────────────
 *
 *   tag → kaydın TÜRÜ (Yeni · İyileştirme · Düzeltme)
 *   caption → kısa tarih (`11 EYL`) + okunmamış noktası
 *   title → kaydın başlığı        description → kaydın ÖZETİ (`body`)
 *   actionLabel → "Yeniliği keşfet"   → `entry.to`
 *
 * ⚠️ **AÇIKLAMA SATIRI BU KARTTA VAR ve bu bilinçli bir istisna.** Deponun
 * 2026-09-11 kuralı "KART = RESİM + BAŞLIK" diyor ve gövde metnini dört
 * görünümden de çıkarmıştı; o karar SIĞDIRMA gerekçesiyle verilmişti.
 * Buradaki istek ise açık: *"mümkün olduğu kadar aynısını yap"* — ve
 * açıklama kaynağın kompozisyonunun taşıyıcı parçası, çıkarılsa başlıkla
 * düğme arasında kaynakta hiç oluşmayan bir komşuluk kalırdı (Ses kartında
 * birebir bu yaşandı). İki satıra kırpılıyor.
 *
 * ── KÜRE ───────────────────────────────────────────────────────────────
 *
 * ⚠️ **DURUM `orbiting`** — giriş ekranı ve panelin boştaki durumunun
 * aynısı (`BrandOrb`daki `IDLE_STATE`). Kart statik bir duyuru; kaydın
 * türünden bir durum uydurmak, kaydın söylemediği bir şeyi söyletmek olurdu.
 *
 * ⚠️ **`BrandOrb` ÇAĞRILMAZ, MASKOT DOĞRUDAN ÇİZİLİR.** O bileşen kişinin
 * küre/maskot TERCİHİNİ okuyor; burası ise bir kart TASARIMI ve `sphere`
 * seçen kişide kompozisyon boşa düşerdi. Kişinin maskot AYARLARI (ifade ·
 * mesh · parıltı · hız · göz kırpma) yine de okunuyor: aynı maskotun ikinci
 * bir yüzeyi, ayrı görünmesi tutarsızlık olurdu.
 *
 * ⚠️ **`followPointer` KAPALI.** Yuva `pointer-events: none` (karusel
 * oklarının tıklamasını yutmasın diye), yani dinleyici zaten hiç
 * tetiklenmezdi; açık bırakmak her karta ölü bir `pointermove` kancası
 * takmak olurdu.
 *
 * ⚠️ **AZALTILMIŞ HAREKET** maskotun kendi CSS keyframe'lerinde çözülüyor
 * (`mascot.mjs`), yani kartın ayrıca bir kapısı yok.
 */

/* ⚠️ Sınır BURADA, `WhatsNewCard`ta değil: orada `lazy()` olsaydı görünüm
   değiştiren kişi bir `Suspense` boşluğu görürdü — kart zaten tembel bir
   parçanın içinde ve ikinci bir boşluk sidebar'ı zıplatlırdı.

   ⚠️ **SINIR `BrandOrb`unkiyle AYNI MODÜL**, yani maskot çizicisi (21 KB)
   iki yüzey arasında TEK parçada paylaşılıyor; ikinci bir sarıcı yazmak onu
   iki kez indirmek olurdu. */
const MascotOrb = lazy(() => import("@/components/brand/mascot/MascotOrb"))

export function PalantirCard({
  t,
  locale,
  entries,
  entry,
  index,
  isUnread,
  active,
  preview = false,
  onSelect,
  onOpenAll,
  onGo,
  onMinimize,
}) {
  const { palette } = usePalette()
  const mascot = useMascotSettings()
  const title = pick(entry.title, locale)
  const body = pick(entry.body, locale)
  const tag = locale === "ar" ? "en" : locale
  const n = entries.length

  return (
    <div className="wn-palantir-scope">
      <article
        className="tyro-release"
        data-active={active ? "true" : undefined}
        aria-label={t("whatsNew.title")}
        aria-roledescription="carousel"
        onKeyDown={(event) => {
          /* Kaynağın kendi klavye jesti: ok tuşları karuseli çevirir. */
          if (n > 1 && (event.key === "ArrowLeft" || event.key === "ArrowRight")) {
            event.preventDefault()
            onSelect((index + (event.key === "ArrowRight" ? 1 : -1) + n) % n)
          }
        }}
      >
        <header className="tr-top">
          <button
            type="button"
            className="tr-label"
            onClick={onOpenAll}
            aria-label={t("whatsNew.seeAll")}
          >
            <span className="tr-dot" aria-hidden="true" />
            {t("whatsNew.card.eyebrow").toLocaleUpperCase(tag)}
          </button>
          <div className="tr-controls">
            <span className="tr-count">{counterText(index, n)}</span>
            {onMinimize && (
              <button
                type="button"
                className="tr-icon"
                onClick={onMinimize}
                aria-label={t("whatsNew.card.minimize")}
              >
                <span className="tr-window-icon tr-minimize" aria-hidden="true" />
              </button>
            )}
          </div>
        </header>

        <div className="tr-content">
          <div className="tr-art">
            <div className="tr-orb" aria-hidden="true">
              {/* ⚠️ `size` bir TAVAN: sarmalayıcı `max-width: 100%` taşıyor ve
                  SVG `width:100%` — gerçek boyu `.tr-orb`un `cqw` ölçüsü
                  veriyor. Yer tutucu kutunun ORANINI (440×470) taşır, yoksa
                  parça inince kart zıplardı. */}
              <Suspense
                fallback={
                  <span
                    aria-hidden="true"
                    className="block w-full"
                    style={{ aspectRatio: "440 / 470" }}
                  />
                }
              >
                <MascotOrb
                  decorative
                  state="orbiting"
                  expression={mascot.expression}
                  paletteId={palette}
                  mesh={mascot.mesh}
                  meshIntensity={mascot.meshIntensity}
                  meshSpread={mascot.meshSpread}
                  glow={mascot.glow}
                  gloss={mascot.gloss}
                  speed={mascot.speed}
                  blink={mascot.blink}
                  followPointer={false}
                  /* ⚠️ ÖNİZLEMEDE HAREKET DURUR. Tercihler'de beş kart yan
                     yana çiziliyor ve hepsi `inert`; beş maskotun 25'er
                     keyframe'ini aynı anda oynatmak, seçim şeridinin bedelsiz
                     olması gereken tek yerde bedel üretirdi. `ShaderOrb`un
                     `paused`ının bu bileşendeki karşılığı. */
                  motion={!preview}
                  size={240}
                />
              </Suspense>
            </div>
            {n > 1 && (
              <>
                <button
                  type="button"
                  className="tr-carousel tr-prev"
                  onClick={() => onSelect((index - 1 + n) % n)}
                  aria-label={t("whatsNew.card.prev")}
                >
                  <span aria-hidden="true">‹</span>
                </button>
                <button
                  type="button"
                  className="tr-carousel tr-forward"
                  onClick={() => onSelect((index + 1) % n)}
                  aria-label={t("whatsNew.card.next")}
                >
                  <span aria-hidden="true">›</span>
                </button>
              </>
            )}
          </div>

          <div className="tr-body">
            <div className="tr-copy" aria-live="polite" aria-atomic="true">
              <span className="sr-only">{t("whatsNew.card.pageAria", { i: index + 1 })}</span>
              <div className="tr-heading">
                <div className="tr-meta">
                  <span className="tr-tag" lang={locale}>
                    {t(`whatsNew.kind.${entry.kind}`).toLocaleUpperCase(tag)}
                  </span>
                  <span className="tr-caption">
                    <time dateTime={entry.date}>{formatCardDate(entry.date, locale)}</time>
                    {isUnread && <span className="tr-unread" aria-hidden="true" />}
                  </span>
                </div>
                {/* Başlık TIKLANIR ve kaydın kendi satırına gider — kartların
                    ortak kuralı; tam metin balonda. */}
                <TitleTooltip label={title}>
                  <button
                    type="button"
                    className="tr-titlebtn"
                    onClick={() => onGo(`/whats-new#${entry.id}`)}
                    aria-label={`${t("whatsNew.title")}: ${title}`}
                  >
                    <h3 className="tr-title">{title}</h3>
                  </button>
                </TitleTooltip>
              </div>
              <p className="tr-description">{body}</p>
            </div>

            <button
              type="button"
              className="tr-cta"
              onClick={() => (entry.to ? onGo(entry.to) : onOpenAll())}
              aria-label={`${t("whatsNew.card.discover")}: ${title}`}
            >
              <span>{t("whatsNew.card.discover")}</span>
              <span className="tr-arrow" aria-hidden="true">↗</span>
            </button>
          </div>
        </div>
      </article>
    </div>
  )
}
