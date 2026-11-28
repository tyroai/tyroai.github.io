import { useEffect, useRef } from "react"
import { drawSpeaking, resolveDotRgb } from "./drawSpeaking"
import "./SpeakingVariants.css"

/**
 * YENİLİKLER MİNİ KARTININ KÜRESİ (2026-09-12, istek üzerine:
 * *"mini Yenilikler kartında yenilik ikonu yerine voice kartındaki orbu
 * kullan"*).
 *
 * ⚠️ **AYNI ÇİZİCİ, İKİNCİ BİR TASARIM DEĞİL.** `drawSpeaking` ve
 * `resolveDotRgb` Ses kartının kendi dosyalarından ÇAĞRILIYOR; geometri,
 * dalga katsayıları ve alfa rampası tek yerde kalıyor. Küreyi burada
 * yeniden çizmek, bir düzeltmeyi ikiye bölmek olurdu.
 *
 * ⚠️ **RENK TARİFİ DE KOPYALANMADI**: `--sp-orb` / `--sp-glow`
 * `SpeakingVariants.css`te Ses · Açık ile AYNI kural bloğunda tanımlı,
 * seçici listesine `.wn-mini-orb` eklendi. Varsayılan kart o görünüm, yani
 * mini küre sol menüdeki kartın küresiyle aynı renkte.
 *
 * ⚠️ **ÜÇ KAPI VAR, DÖRDÜNCÜSÜ YOK.** Azaltılmış hareket · sekme gizli ·
 * görüş alanı dışı korundu; DURAKLAT DÜĞMESİ yok — 40 piksellik bir kürenin
 * yanına ikinci bir dokunma hedefi koymak, mini kartın kazandırdığı yerin
 * bir kısmını geri alırdı. Azaltılmış hareket kipi erişilebilirlik tarafını
 * zaten kapatıyor.
 *
 * ⚠️ **İMLEÇ ÇEKİMİ YOK.** Mini kart YALNIZ telefonda çiziliyor
 * (`SidebarWhatsNew`, `isMobile` dalı) ve orada imleç diye bir şey yok;
 * `pointermove` dinlemek her dokunuşta boşa hesap demekti.
 *
 * ⚠️ **TUVAL KARENİN %117'Sİ.** Çizilen kürenin yarıçapı 292 birimlik
 * alanın 94'ü, yani görünen küre tuvalin ~%64'ü. Ses kartında stage 128 ·
 * tuval 150 (×1,17) ve bu oran burada da korunuyor — yoksa küre karenin
 * içinde gereğinden küçük kalırdı.
 */
export function MiniOrb() {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    let side = 0
    const setupCanvas = () => {
      const next = Math.round(canvas.getBoundingClientRect().width)
      if (!next || next === side) return false
      side = next
      // ⚠️ `canvas.width` yazmak tuvali TEMİZLER ve dönüşümü sıfırlar; ölçek
      // hemen ardından yeniden kuruluyor, boyamayı çağıran yapıyor.
      canvas.width = Math.round(side * dpr)
      canvas.height = Math.round(side * dpr)
      ctx.setTransform((dpr * side) / 292, 0, 0, (dpr * side) / 292, 0, 0)
      return true
    }
    setupCanvas()

    /* Renk TUVALİN `color`undan okunur, özel değişkenden DEĞİL: bir özel
       değişkenin hesaplanmış değeri çözülmemiş token dizisidir ve içindeki
       `var()` canvas'a gidince nokta siyah çizilir (Ses ailesinde ölçüldü). */
    let rgb = resolveDotRgb(canvas, "color", 0, [0, 0, 0])
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)")
    let elapsed = 900
    let raf = 0
    let visible = true
    let previous = 0
    let lastDraw = -Infinity
    let running = false

    const paint = () => drawSpeaking(ctx, elapsed, rgb)
    paint()

    const loop = (now) => {
      if (!running) return
      elapsed += previous ? Math.min(now - previous, 50) : 0
      previous = now
      if (now - lastDraw >= 1000 / 30) {
        paint()
        lastDraw = now
      }
      raf = requestAnimationFrame(loop)
    }
    const sync = () => {
      const shouldRun = visible && !document.hidden && !motion.matches
      if (shouldRun && !running) {
        running = true
        previous = 0
        raf = requestAnimationFrame(loop)
      } else if (!shouldRun && running) {
        running = false
        cancelAnimationFrame(raf)
      }
    }

    const observer =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(([e]) => {
            visible = e.isIntersecting
            sync()
          })
        : null
    observer?.observe(canvas)
    const sizeWatcher =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            if (setupCanvas()) paint()
          })
        : null
    sizeWatcher?.observe(canvas)
    // Palet/tema değişimi React ağacına uğramıyor ve canvas `var()` okumuyor.
    const themeWatcher = new MutationObserver(() => {
      rgb = resolveDotRgb(canvas, "color", 0, [0, 0, 0])
      paint()
    })
    themeWatcher.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-palette", "class"],
    })
    motion.addEventListener("change", sync)
    document.addEventListener("visibilitychange", sync)
    sync()
    return () => {
      running = false
      cancelAnimationFrame(raf)
      observer?.disconnect()
      sizeWatcher?.disconnect()
      themeWatcher.disconnect()
      motion.removeEventListener("change", sync)
      document.removeEventListener("visibilitychange", sync)
    }
  }, [])

  /* ⚠️ DEKORATİF, `role="img"` DEĞİL. Ses kartında tuval kartın TEK görseli
     ve kendi adını taşıyor; burada başlık hemen yanında duruyor, yani küreye
     ikinci bir ad vermek ekran okuyucuda aynı şeyi iki kez söyletirdi. */
  return (
    <span className="wn-mini-orb" aria-hidden="true">
      <canvas ref={canvasRef} />
    </span>
  )
}
