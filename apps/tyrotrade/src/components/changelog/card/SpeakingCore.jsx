import { useEffect, useId, useRef, useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon"
import ArrowShrink02Icon from "@hugeicons/core-free-icons/ArrowShrink02Icon"
import ArrowLeft01Icon from "@hugeicons/core-free-icons/ArrowLeft01Icon"
import { pick } from "../entryText"
import { drawSpeaking, resolveDotRgb } from "./drawSpeaking"
import "./SpeakingCard.css"
import "./SpeakingVariants.css"

/**
 * ═══════════════════════════════════════════════════════════════════════
 *  SES ailesinin ORTAK gövdesi — üç görünüm, tek kompozisyon
 * ═══════════════════════════════════════════════════════════════════════
 *
 * Kaynak: `~/Documents/Codex/2026-09-06/ai/outputs/tyro-whats-new-react 2`
 * (`TyroWhatsNewCard.tsx` + `.css` + `drawSpeaking.ts`).
 *
 * ⚠️ **ÜÇ GÖRÜNÜM AYNI DOSYADAN ÇİZİLİR, KOPYALANMAZ** (2026-09-11, istek:
 * *"bu voice kartın bir tane light temalı kartını yapacaz… bir tane daha
 * bunun versiyonunu yapalım alternatif, bu sefer orbu cursor gravity li"*).
 * Üçü de aynı DOM, aynı ölçüler, aynı akış; ayrışan iki şey var ve ikisi de
 * PROP: kabuğun token bloğu (`variant` → CSS sınıfı) ve kürenin çekim kipi
 * (`orbMode`). Üç ayrı bileşen yazılsaydı bir düzeltme üçe bölünür ve
 * zamanla üç farklı karta dönüşürlerdi — bu depoda `composePnlSummary` ile
 * bir kez ödenmiş ders.
 *
 * ⚠️ **UYARLAMA YALNIZ İKİ EKSENDE: BOYUT VE RENK** (2026-09-11, sahada
 * bildirildi: *"ben sana ne verdim sen ne yaptın… sadece teknik boyut ve
 * renk olarak uyarla, full değiştirmişsin"*). Yeni iki görünüm de bu kurala
 * uyar: tek değişen RENK bloğu (açık tema · palet-baskın koyu) ve kürenin
 * DAVRANIŞI, ki o da ayrıca istendi.
 *
 * ⚠️ **BAŞLIK VE CTA ÖLÇÜLERİ ÖZGÜN DOSYANIN KENDİSİ.** Lansman ile AI Hub
 * bir dönem ortak bir `cardCopy.css` paylaşıyordu ve bu kart onu BİLİNÇLİ
 * OLARAK kullanmıyordu: özgün dosyanın kendi `h3` ve `.wn-cta` ölçüleri var
 * ve sadakat onları gerektiriyor. O iki kart 2026-09-15'te silinince ortak
 * dosya da gitti; burada değişen bir şey olmadı. Sınıf adları yine de
 * `.wn-speaking` ile kapsanır — çakışma riski ileride geri gelebilir.
 *
 * ⚠️ **ANİMASYON GEOMETRİSİ BİREBİR** (`drawSpeaking.js`): 18 şerit × 84
 * adım, onaylanan dikey yön, dalga katsayıları, perspektif, z sıralaması.
 * Değişen tek şey nokta rengi — palete bağlandı, çünkü canvas `var()`
 * okumuyor ve renk uyarlaması istenen iki eksenden biri.
 *
 * ⚠️ **DÖRT KAPI: azaltılmış hareket · sekme gizli · görüş alanı dışı ·
 * duraklat düğmesi.** İlk üçü kaynağın kendi kurgusu ve aynen korundu.
 * `elapsed` REF'te tutulur: her karede `setState` saniyede 30 render olurdu.
 *
 * ⚠️ **İMLEÇ ÇEKİMİ BİZİM.** ⚠️ `thinking-orbs` paketinin aynı adlı özelliği
 * DEĞİL — ölçüldü, kurulu VE en yeni sürümde (0.3.1) öyle bir prop yok,
 * ayrıntı `drawSpeaking.js`te. Hedef `pointermove`da, görünen değer
 * döngüde yaylanır; ikisi de REF, çünkü her fare hareketinde `setState`
 * saniyede onlarca render demek olurdu.
 *
 * ⚠️ **KAŞ VE BAŞLIK TIKLANIR** (2026-09-11, istek: "whats new ve başlık
 * tıklanabilir olsun, tıkladığımızda ilgili yeniliği yenilik sayfasında
 * görelim"). İkisi de `/whats-new#<kayıt-id>`ye gider — öteki iki kartta
 * kaş sayfanın BAŞINA götürüyordu, burada istek ikisinin de KAYDA gitmesi.
 *
 * ⚠️ **TEK EKLENTİ: karusel kenarları.** Özgün kartta sayfalayıcı yok ama
 * bu kart üç kaydı çeviriyor ve jest öteki iki kartta istek üzerine
 * kurulmuştu. İstenirse tek blok silinir.
 */
/**
 * Varsayılan nokta tarifi — özgün koyu kartınki.
 *
 * ⚠️ **MODÜL DÜZEYİNDE, VARSAYILAN PROP DEĞERİNİN İÇİNDE DEĞİL.** İçeride
 * yazılsaydı her render'da YENİ bir dizi doğar, efektin bağımlılığı her
 * render'da değişir ve tuval saniyede onlarca kez yeniden kurulurdu.
 * İhraç EDİLMİYOR: bir bileşen dosyasından sabit ihraç etmek fast
 * refresh'i bozuyor (bu depoda `KIND_STYLE` ile bir kez ölçüldü).
 */
const VOICE_DOT = { prop: "--brand-to", mix: 0.6, target: [255, 255, 255] }

export function SpeakingCore({
  t,
  locale,
  entries,
  entry,
  index,
  active,
  onSelect,
  onOpenAll,
  onGo,
  /* özgün `autoPlay` prop'u: çağıran kartı DURMUŞ açtırabiliyor. Bugün
     kimse `false` geçmiyor ama kontrolü düşürmek de bir sapmaydı. */
  autoPlay = true,
  /** Kabuğun token bloğu: "" (özgün koyu) · "light" · "gravity". */
  variant = "",
  /** Kürenin çekim kipi: "lean" (sakin eğilme) · "well" (çekim kuyusu). */
  orbMode = "lean",
  /**
   * Verilirse sağ üstteki düğme KÜÇÜLT olur ve buna basılır (2026-09-13,
   * istek üzerine). Verilmezse DURAKLAT kalır.
   *
   * ⚠️ **İKİSİ AYNI ANDA ÇİZİLMEZ — İSTEK "YERİNE" DİYORDU** (*"duraksama
   * pause butonu yerine minimalize butonu olsun"*). Bedeli açık ve kabul
   * edilmiş: masaüstünde kart küçültülmediği sürece animasyonu ELLE
   * durdurmanın yolu kalmıyor. Kalan üç kapı yerinde (azaltılmış hareket ·
   * sekme gizli · görüş alanı dışı), yani boşta boyama yine yok; küçültmek
   * de fiilen dördüncü kapı — küçültülmüş kartta tuval hiç mount edilmiyor.
   *
   * ⚠️ **TERCİHLER ÖNİZLEMESİNDE DURAKLAT KALIR**: orada küçültülecek bir
   * şey yok (önizleme `inert`) ve ölü bir düğme çizmek, affordansın yalan
   * söylemesi olurdu.
   */
  onMinimize,
  /**
   * Nokta renginin tarifi — TUVALİN üstünden okunur.
   * ⚠️ `prop` iki biçimde gelebilir ve ayrım kritik: `--brand-to` gibi
   * DÜZ bir değişken (değeri literal bir hex, doğrudan okunabilir) ya da
   * `color` gibi GERÇEK bir özellik. İkincisi, palete bağlı bir rengin tek
   * güvenli yolu: içinde `var()` taşıyan bir özel değişken çözülmemiş
   * döner ve nokta siyah çizilir (ölçüldü, bkz. `drawSpeaking.js`).
   */
  dot = VOICE_DOT,
}) {
  const rootRef = useRef(null)
  const canvasRef = useRef(null)
  const elapsedRef = useRef(900)
  /* İmleç çekimi: HEDEF pointermove'da yazılır, GÖRÜNEN değer çizim
     döngüsünde ona doğru yaylanır. İkisi de ref — her fare hareketinde
     `setState` çağırmak saniyede onlarca render demek olurdu.
     `k` çekimin GÜCÜ: imleç kartın üstündeyken 1'e, çıkınca 0'a yaylanır.
     Ayrı bir alan şart — (0,0) geçerli bir imleç konumu (tam merkez), yani
     "çekim yok"u koordinattan okumak mümkün değil. */
  const pullTargetRef = useRef({ x: 0, y: 0, k: 0 })
  const pullRef = useRef({ x: 0, y: 0, k: 0 })
  const [paused, setPaused] = useState(!autoPlay)
  const titleId = useId()
  const { prop: dotProp, mix: dotMix, target: dotTarget } = dot

  useEffect(() => {
    const canvas = canvasRef.current
    const root = rootRef.current
    if (!canvas || !root) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    // Kaynağın `setTransform` kurgusu: çizim alanı 292 birim, tuvalin piksel
    // boyu ise gerçek CSS boyu × dpr. Özgün dosya 184'ü sabit yazıyor
    // burada ölçülüyor, çünkü kart genişliğe oranla küçülüyor.
    //
    // ⚠️ **ÖLÇÜ BİR KEZ ALINMAZ — SIDEBAR AÇILIP KAPANINCA DEĞİŞİYOR**
    // (2026-09-11, sahada bildirildi: "sidebar'ı açıp kapatınca bozuluyor,
    // sonra pause/play yapınca düzeliyor"). Kart daraltılmış kipte sökülüp
    // yeniden kuruluyor ve ilk ölçü AÇILMA ANİMASYONU SÜRERKEN alınıyordu:
    // CSS genişliği son değerine otururken tuvalin piksel kutusu ve ölçek
    // ara değerde kalıyor, küre bozuk çiziliyordu. Duraklat/oynat'ın
    // düzeltmesinin sebebi de buydu — efekt `paused`e bağlı, basınca
    // yeniden ölçüyordu.
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    let side = 0
    const setupCanvas = () => {
      const next = Math.round(canvas.getBoundingClientRect().width)
      // 0 genişlik: düzen henüz kurulmadı ya da kart gizli — dokunma.
      if (!next || next === side) return false
      side = next
      // ⚠️ `canvas.width` yazmak tuvali TEMİZLER ve dönüşümü sıfırlar; ölçek
      // bu yüzden hemen ardından yeniden kuruluyor, boyamayı çağıran yapıyor.
      canvas.width = Math.round(side * dpr)
      canvas.height = Math.round(side * dpr)
      ctx.setTransform((dpr * side) / 292, 0, 0, (dpr * side) / 292, 0, 0)
      return true
    }
    setupCanvas()

    let rgb = resolveDotRgb(canvas, dotProp, dotMix, dotTarget)
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)")
    let raf = 0
    let visible = true
    let previous = 0
    let lastDraw = -Infinity
    let running = false

    const paint = () => drawSpeaking(ctx, elapsedRef.current, rgb, pullRef.current, orbMode)
    paint()

    /* ⚠️ ÇEKİM KARTIN TAMAMINI DİNLER, yalnız tuvali değil: imleç kartın
       herhangi bir yerindeyken küre ona tepki veriyor. Değer, tuvalin
       MERKEZİNE göre -1..1'e normalleniyor ve 1'de kırpılıyor; kırpma
       olmasa kartın köşesinde çekim ikiye katlanırdı. */
    const onPointerMove = (e) => {
      const box = canvas.getBoundingClientRect()
      const cx = box.left + box.width / 2
      const cy = box.top + box.height / 2
      const half = box.width / 2 || 1
      const clamp = (v) => Math.max(-1, Math.min(1, v))
      pullTargetRef.current = {
        x: clamp((e.clientX - cx) / half),
        y: clamp((cy - e.clientY) / half),
        k: 1,
      }
    }
    const onPointerLeave = () => {
      pullTargetRef.current = { ...pullTargetRef.current, x: 0, y: 0, k: 0 }
    }

    const loop = (now) => {
      if (!running) return
      elapsedRef.current += previous ? Math.min(now - previous, 50) : 0
      previous = now
      // Yay: hedefe kare başına %12 yaklaş. Sert atlamayı yumuşatıyor ve
      // imleç karttan çıkınca küreyi kendiliğinden yerine döndürüyor.
      const target = pullTargetRef.current
      const seen = pullRef.current
      pullRef.current = {
        x: seen.x + (target.x - seen.x) * 0.12,
        y: seen.y + (target.y - seen.y) * 0.12,
        k: seen.k + (target.k - seen.k) * 0.12,
      }
      if (now - lastDraw >= 1000 / 30) {
        paint()
        lastDraw = now
      }
      raf = requestAnimationFrame(loop)
    }
    const sync = () => {
      const shouldRun = !paused && visible && !document.hidden && !motion.matches
      if (shouldRun && !running) {
        running = true
        previous = 0
        raf = requestAnimationFrame(loop)
      } else if (!shouldRun && running) {
        running = false
        cancelAnimationFrame(raf)
      }
    }
    // Palet/tema değişimi React ağacına uğramıyor ve canvas `var()` okumuyor
    // aynı desen `useResolvedBrandAccent`te de var.
    const repaintColour = () => {
      rgb = resolveDotRgb(canvas, dotProp, dotMix, dotTarget)
      paint()
    }

    const observer =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(([e]) => {
            visible = e.isIntersecting
            sync()
          })
        : null
    observer?.observe(canvas)
    // Genişlik değişimini izler: sidebar açılıp kapanırken ve yoğunluk kuralı
    // kök yazıyı değiştirdiğinde kart yeniden boyutlanıyor.
    const sizeWatcher =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            if (setupCanvas()) paint()
          })
        : null
    sizeWatcher?.observe(canvas)
    const themeWatcher = new MutationObserver(repaintColour)
    themeWatcher.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-palette", "class"],
    })
    motion.addEventListener("change", sync)
    document.addEventListener("visibilitychange", sync)
    root.addEventListener("pointermove", onPointerMove)
    root.addEventListener("pointerleave", onPointerLeave)
    sync()
    return () => {
      running = false
      cancelAnimationFrame(raf)
      observer?.disconnect()
      sizeWatcher?.disconnect()
      themeWatcher.disconnect()
      motion.removeEventListener("change", sync)
      document.removeEventListener("visibilitychange", sync)
      root.removeEventListener("pointermove", onPointerMove)
      root.removeEventListener("pointerleave", onPointerLeave)
    }
  }, [paused, orbMode, dotProp, dotMix, dotTarget])

  return (
    /* ⚠️ Kapsayıcı AYRI bir sarmalayıcıda: bir eleman kendi boyutunu
       sorgulayamıyor, yoksa kartın kendi köşe yarıçapı görüntü alanına
       göre çözülüyor (ölçüldü: 16 yerine 35,4px). */
    <div className="wn-speaking-scope">
      <aside
        ref={rootRef}
        aria-labelledby={titleId}
        className={`wn-speaking ${variant ? `wn-speaking-${variant}` : ""} ${
          active ? "wn-speaking-active" : ""
        }`}
      >
        <div className="wn-top">
          {/* özgün: sabit "WHAT'S NEW" — burada aynı slot, i18n'den. `lang` şart:
            CSS büyük harf kuralı Türkçe'de `i → İ` için dili bilmeli. */}
          <button
            type="button"
            className="wn-label"
            lang={locale}
            style={{ textTransform: "uppercase" }}
            onClick={() => onGo(`/whats-new#${entry.id}`)}
            aria-label={`${t("whatsNew.title")}: ${pick(entry.title, locale)}`}
          >
            <span className="wn-dot" aria-hidden="true" />
            {t("whatsNew.title")}
          </button>
          {onMinimize ? (
            /* Küçült: aynı yuva, aynı ölçü, aynı hover — değişen yalnız glif
               ve eylem. Yeni bir düğme tarifi açmak, kartın sağ üst köşesinde
               iki farklı dokunma hedefi boyu demekti. */
            <button
              className="wn-pause"
              type="button"
              onClick={onMinimize}
              aria-label={t("whatsNew.card.minimize")}
            >
              <HugeiconsIcon icon={ArrowShrink02Icon} className="wn-pause-glyph" strokeWidth={2} />
            </button>
          ) : (
            <button
              className="wn-pause"
              type="button"
              onClick={() => setPaused((value) => !value)}
              aria-label={paused ? t("whatsNew.card.play") : t("whatsNew.card.pause")}
              aria-pressed={paused}
            >
              <span className={paused ? "wn-play-triangle" : "wn-pause-bars"} aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="wn-visual">
          <canvas ref={canvasRef} role="img" aria-label={t("whatsNew.card.speakingAlt")} />
          {entries.length > 1 && (
            <>
              <button
                type="button"
                className="wn-edge wn-edge-prev"
                onClick={() => onSelect((index - 1 + entries.length) % entries.length)}
                aria-label={t("whatsNew.card.prev")}
              >
                <HugeiconsIcon icon={ArrowLeft01Icon} strokeWidth={2.2} />
              </button>
              <button
                type="button"
                className="wn-edge wn-edge-next"
                onClick={() => onSelect((index + 1) % entries.length)}
                aria-label={t("whatsNew.card.next")}
              >
                <HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={2.2} />
              </button>
            </>
          )}
        </div>

        <div className="wn-body" aria-live="polite">
          <span className="sr-only">{t("whatsNew.card.pageAria", { i: index + 1 })}</span>
          {/* özgün: sabit "TYRO VOICE" — burada aynı slot, kaydın TÜRÜ.
              ⚠️ Bir tur buraya tarih ve okunmamış noktası da eklenmişti
              özgün kaş TEK SATIRLIK sola yaslı bir etiket ve denetimde sapma
              olarak çıktı. İkisi de öteki iki kartta duruyor. */}
          <p className="wn-kicker" lang={locale} style={{ textTransform: "uppercase" }}>
            {t(`whatsNew.kind.${entry.kind}`)}
          </p>
          {/* ⚠️ Düğme BAŞLIĞIN İÇİNDE, başlık düğmenin içinde değil: `<h3>`
              bir `<button>`ın içinde geçersiz HTML ve `aria-labelledby`
              hedefi olan başlık da kaybolurdu. Bu yönde ikisi de duruyor. */}
          <h3 id={titleId}>
            <button
              type="button"
              className="wn-titlelink"
              onClick={() => onGo(`/whats-new#${entry.id}`)}
            >
              {pick(entry.title, locale)}
            </button>
          </h3>
          <button
            className="wn-cta"
            type="button"
            onClick={() => (entry.to ? onGo(entry.to) : onOpenAll())}
          >
            {t("whatsNew.card.discover")}
            <span className="wn-arrow" aria-hidden="true">
              ↗
            </span>
          </button>
        </div>
      </aside>
    </div>
  )
}
