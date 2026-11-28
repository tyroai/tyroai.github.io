/**
 * TYRO "Speaking" — noktalı ışık şeridi.
 *
 * Kaynak: kullanıcının verdiği `drawSpeaking.ts`
 * (`~/Documents/Codex/2026-09-06/ai/outputs/tyro-whats-new-react 2`).
 * GEOMETRİ BİREBİR TAŞINDI: 18 şerit × 84 adım, `inclination` 0,85, dalga
 * katsayıları, 94'lük yarıçap, 360'lık perspektif, hacim için 120 soluk
 * nokta ve z'ye göre sıralama — hiçbiri değişmedi.
 *
 * ⚠️ **DEĞİŞEN TEK ŞEY NOKTANIN RENGİ.** Özgün dosya sabit bir açık mavi
 * yazıyor (`hsla(214,58%,79%,…)`); bizde renk PALETTEN gelir ve çağıran
 * hazır `[r,g,b]` olarak verir. Sebep: bu depodaki kartların tek uyarlama
 * kuralı "ölçü ve kompozisyon özgün, renk bizim".
 *
 * ⚠️ **CANVAS `var()` OKUMAZ** — bu yüzden renk burada değil, bileşende
 * çözülür (`getComputedStyle` + canvas `fillStyle` turu). Aynı karar
 * `useResolvedBrandAccent`te de yazılı: MapLibre ve recharts de `var()`
 * kabul etmiyor.
 *
 * ⚠️ **ÇİZİM ALANI 292×292 BİRİMDİR**, tuvalin piksel boyu değil. Çağıran
 * `setTransform` ile ölçekliyor; buradaki sayılar o yüzden kartın
 * genişliğinden bağımsız ve özgün dosyayla aynı kalabiliyor.
 */

/**
 * İmleç çekimi KAPALI hâli — çağıran hiç vermezse kullanılan sabit.
 *
 * ⚠️ **BU EFEKT `thinking-orbs` PAKETİNİN "cursor gravity"Sİ DEĞİL.**
 * Ölçüldü (2026-09-11, kurulu 0.3.1 VE npm'deki en yeni sürüm aynı):
 * `ThinkingOrbProps` yalnız `state · size · theme · speed · paused · style`
 * taşıyor; "gravity" ve "sprite" kelimeleri paketin HİÇBİR dosyasında
 * geçmiyor. Sahada görülen `gravity={{ sprite: … }}` örneği paketin
 * yayınlanmamış katmanına ait. İkinci engel yapısal: `OrbSize` tam olarak
 * `64 | 20` ve bu kartın küresi 150 birim — 64px'lik bir orb kompozisyonu
 * bozardı. Bu yüzden çekim BİZİM ve kullanıcının kendi `drawSpeaking`i
 * üzerinde çalışıyor.
 */
export const ZERO_PULL = { x: 0, y: 0, k: 0 }

/** `lean` kipinin çizim birimi cinsinden en büyük kayması. Küçük tutuluyor:
 *  büyük değerde küre "eğilmek" yerine dağılıyor (denendi). */
const PULL_REACH = 13

/** `well` kipi: imlecin çevresinde noktaların hissettiği yarıçap ve en
 *  büyük kayma. Yarıçap kürenin (94) üçte birinden küçük — kuyu YEREL
 *  olmalı, yoksa bütün küre topluca öteleniyor ve "çekim" okunmuyor. */
const WELL_REACH = 30
const WELL_PULL = 21

/**
 * @param mode `"lean"` — bütün nokta alanı imlece doğru eğilir (özgün
 *   kartın sakin yorumu). `"well"` — imlecin çevresinde gerçek bir çekim
 *   kuyusu: yakın noktalar imlece koşar, büyür ve parlar; uzaktakiler
 *   hiç kımıldamaz. `pull.k` kuyunun gücü (imleç kartın üstündeyken 1).
 */
export function drawSpeaking(ctx, ms, rgb, pull = ZERO_PULL, mode = "lean") {
  const [r, g, b] = rgb
  ctx.clearRect(0, 0, 292, 292)
  ctx.save()
  ctx.translate(146, 146)
  ctx.scale(1, -1)
  ctx.globalAlpha = 1

  const dots = []
  const phase = (ms / 1000) * 1.65
  const inclination = 0.85

  for (let lane = 0; lane < 18; lane++) {
    const offset = (lane - 8.5) * 0.065
    const edge = Math.abs(lane - 8.5) / 8.5
    for (let step = 0; step < 84; step++) {
      const angle = (step / 84) * Math.PI * 2
      const ripple =
        0.14 * Math.sin(angle * 3 - phase * 1.6 + lane * 0.19) + 0.055 * Math.sin(angle * 5 + phase)
      const perpendicular = offset + ripple
      const normalizer = 1 / Math.sqrt(1 + perpendicular * perpendicular)
      const x = Math.cos(angle) * 94 * normalizer
      const y =
        (Math.sin(angle) * Math.cos(inclination) - perpendicular * Math.sin(inclination)) *
        94 *
        normalizer
      const z =
        (Math.sin(angle) * Math.sin(inclination) + perpendicular * Math.cos(inclination)) *
        94 *
        normalizer
      const depth = (z / 94 + 1) / 2
      const perspective = 360 / (360 - z)
      dots.push({
        x: x * perspective,
        y: y * perspective,
        z,
        r: (0.65 + depth * 0.65) * (1 - edge * 0.2),
        alpha: (0.2 + depth * 0.58) * (1 - edge * 0.2),
      })
    }
  }

  // Akan şeridin çevresindeki küresel hacmi koruyan birkaç soluk nokta.
  for (let point = 0; point < 120; point++) {
    const y = 1 - ((point + 0.5) / 120) * 2
    const radius = Math.sqrt(1 - y * y)
    const a = point * 2.399963
    const x = Math.cos(a) * radius * 94
    const z = Math.sin(a) * radius * 94
    const p = 360 / (360 - z)
    dots.push({ x: x * p, y: y * 94 * p, z, r: 0.6, alpha: 0.07 + (0.07 * (z / 94 + 1)) / 2 })
  }

  // İmlecin çizim uzayındaki yeri. `pull` -1..1 aralığında ve tuvalin
  // YARISINA göre normalize edilmiş; 146 o yarının birim karşılığı.
  const gx = pull.x * 146
  const gy = pull.y * 146
  const k = mode === "well" ? pull.k || 0 : 0

  dots.sort((a, c) => a.z - c.z)
  for (const dot of dots) {
    let { x, y, r: dotR, alpha } = dot
    if (k > 0) {
      // ÇEKİM KUYUSU: kayma imlece olan uzaklıkla düşer (yumuşak, tepesi
      // imlecin üstünde 1). Yakın noktalar aynı zamanda büyüyüp parlıyor —
      // yalnız yer değiştirselerdi hareket "kayma" diye okunurdu, "çekim"
      // diye değil.
      const dx = gx - x
      const dy = gy - y
      const d2 = dx * dx + dy * dy
      const falloff = (WELL_REACH * WELL_REACH) / (d2 + WELL_REACH * WELL_REACH)
      const d = Math.sqrt(d2) || 1
      const shift = k * WELL_PULL * falloff
      x += (dx / d) * shift
      y += (dy / d) * shift
      dotR *= 1 + falloff * k * 0.85
      alpha = Math.min(1, alpha * (1 + falloff * k * 1.15))
    } else if (mode !== "well") {
      // EĞİLME: öne bakan noktalar arkadakilerden DAHA ÇOK kayar
      // (`lean` 0..1). Aynı kaymayı herkese uygulamak küreyi topluca
      // ötelerdi; derinliğe bağlı olunca küre imlece doğru EĞİLİYOR gibi
      // okunuyor. Katsayı `PULL_REACH` ile sınırlı, yani şekil bozulmuyor.
      //
      // ⚠️ **DİKEY İŞARET DÜZELTİLDİ** (2026-09-11): tuval `scale(1,-1)`
      // taşıyor, yani ÇİZİM uzayında +y YUKARI. `pull.y` imleç merkezin
      // üstündeyken pozitif; eski satır `dot.y - pull.y * …` yazıyordu ve
      // küre imleçten UZAĞA eğiliyordu — yatayda doğru, dikeyde ters.
      const lean = (dot.z / 94 + 1) / 2
      x += pull.x * PULL_REACH * lean
      y += pull.y * PULL_REACH * lean
    }
    ctx.beginPath()
    ctx.arc(x, y, dotR, 0, Math.PI * 2)
    ctx.fillStyle = `rgba(${r},${g},${b},${alpha})`
    ctx.fill()
  }
  ctx.restore()
}

/** Karışımın varsayılan hedefi: beyaz. */
const WHITE = [255, 255, 255]

/**
 * Bir CSS rengini `[r,g,b]`ye çözer ve HEDEF RENGE DOĞRU karıştırır.
 *
 * ⚠️ **RENK PİKSELDEN OKUNUR, `fillStyle`ın DÖNDÜRDÜĞÜ DİZEDEN DEĞİL.**
 * Eski sürüm `ctx.fillStyle`ı geri okuyup `#rrggbb` / `rgb(...)` bekliyordu;
 * bir renk `oklch(...)` olarak verildiğinde tarayıcı onu AYNEN geri veriyor
 * ve düz bir sayı yakalayıcısı `0.38 / 0.15 / 242`yi rgb sanıyor. Aynı tuzak
 * bu depoda iki kez ölçümü yalancı yaptı. Tek güvenilir çözücü 1×1 bir
 * tuvale boyayıp `getImageData` ile okumaktır.
 *
 * ⚠️ **ÖZEL DEĞİŞKEN İLE GERÇEK ÖZELLİK AYRI OKUNUR — ÖLÇÜLMÜŞ HATA.**
 * `getComputedStyle(el).getPropertyValue("--x")` değeri ÇÖZMEZ, ham token
 * dizisini döndürür: içinde `var(--brand-to)` varsa canvas onu anlamaz,
 * `fillStyle` atanmaz ve nokta SİYAH çizilir (ölçüldü — iki yeni kartın
 * küresi tam olarak böyle kayboldu). Palete bağlı bir rengi okumanın yolu
 * onu GERÇEK bir özelliğe yazmaktır (burada tuvalin `color`u); gerçek
 * özelliğin hesaplanmış değeri her zaman çözülmüş olur. Bu yüzden `prop`
 * `--` ile başlamıyorsa doğrudan hesaplanmış stilden okunur.
 *
 * Karıştırma bir GÜVENCEdir, süs değil: noktalar kartın zemininin üstünde
 * çiziliyor ve bazı paletlerde marka rengi o zeminden ayrışamıyor. Rengin
 * tamamını CSS'e taşıyan çağıran `mix: 0` geçer.
 */
export function resolveDotRgb(el, prop = "--brand-to", mix = 0.6, target = WHITE) {
  const fallback = [214, 232, 255]
  try {
    const cs = getComputedStyle(el)
    const raw = (prop.startsWith("--") ? cs.getPropertyValue(prop) : cs[prop] || "").trim()
    if (!raw) return fallback
    const canvas = document.createElement("canvas")
    canvas.width = 1
    canvas.height = 1
    const ctx = canvas.getContext("2d", { willReadFrequently: true })
    if (!ctx) return fallback
    // Nişan rengi: `fillStyle` GEÇERSİZ bir değerde sessizce eskisinde kalır,
    // yani "ayrıştırılamadı"yı ancak değişmemiş olmasından anlıyoruz.
    const sentinel = "#010203"
    ctx.fillStyle = sentinel
    ctx.fillStyle = raw
    if (ctx.fillStyle === sentinel) return fallback
    ctx.fillRect(0, 0, 1, 1)
    const data = ctx.getImageData(0, 0, 1, 1).data
    // Saydam bir renk beyaz yerine kendi alfasıyla okunurdu; kürenin rengi
    // opak olmak zorunda, o yüzden alfa yok sayılıyor.
    return [data[0], data[1], data[2]].map((c, i) => Math.round(c + (target[i] - c) * mix))
  } catch {
    return fallback
  }
}
