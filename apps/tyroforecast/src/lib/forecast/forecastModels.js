// ════════════════════════════════════════════════════════════════════════════
// Model kataloğu — SAF VERİ, motor kodu yok
// ────────────────────────────────────────────────────────────────────────────
// Bu liste yalnızca etiket/açıklama taşır ve Anasayfa da (ForecastMiniChart,
// homeSnapshot) kullanıyor. salesForecast.js içinde durduğu sürece, sadece bir
// etiket okumak isteyen Anasayfa TÜM tahmin motorunu (~76 KB) açılış paketine
// çekiyordu. Ayrı modül olması açılışta gereksiz kod yüklenmesini önlüyor.
//
// salesForecast.js bunu yeniden dışa aktarıyor; eski importlar çalışmaya
// devam ediyor.
// ════════════════════════════════════════════════════════════════════════════

export const FORECAST_MODELS = [
  {
    id: 'hw',
    label: 'Holt-Winters',
    short: 'Trend + yıllık mevsim',
    description: 'Üçlü üstel düzleme (Triple Exponential Smoothing) — seviye, trend ve yıllık mevsimselliği additive ve multiplicative variantlarda paralel deniyor, daha düşük hatalı seçiliyor. Damped trend (φ) uzun horizon\'da şişmeyi engelliyor.',
    strength: 'Yıllık mevsimsel desen + büyüme trendi olan stabil seriler için en güçlüsü. Ramazan-bayram gibi yıllık tekrar eden pikleri yakalar.',
    weakness: 'Yapısal kırılmalara (acquisition, kapanma) ve düzensiz/sıçramalı seriler için zayıf. En az 24 ay tarihçe gerekir.',
    whenToUse: 'Düzenli aylık satış akışı olan B2B trader\'lar (TYRO Foods, TYRO Anadolu domestic, TYRO Hasat B2C).',
    formula: 'L_t = α(y_t/S_{t-m}) + (1-α)(L_{t-1} + φ·T_{t-1})',
  },
  {
    id: 'stlOut',
    label: 'Outlier STL+ETS',
    short: 'Outlier toleranslı dekompozisyon',
    description: 'STL+ETS\'in outlier-dayanıklı versiyonu. IQR bazlı eşiği aşan değerleri eşiğe KIRPAR (winsorize) — yerel medyana ezmez, böylece büyük ama gerçek sevkiyatın hacmi korunur, sadece dekompozisyona etkisi sınırlanır. Aralıklı serilerde eşik yalnızca sıfır olmayan aylardan kurulur; sıfır aylar hiçbir zaman outlier sayılmaz.',
    strength: 'Düzensiz büyük sıçramalar (vessel sevkiyatları, tek seferlik kontratlar) modeli bozmuyor. Trend + mevsim hâlâ yakalanır.',
    weakness: 'Sadece 24+ ay tarihçede çalışır; altında düz STL+ETS\'e düşer. Çok kısa pencerede eşik kurulamayabilir.',
    whenToUse: 'Vessel-bazlı uluslararası trader\'lar (Mesopotamia, TYRO Foods) — anomaliler genellikle gerçek tek seferlik olaylardır.',
    formula: 'y_t ← clip(y_t, Q1−3·IQR, Q3+3·IQR) → STL',
  },
  {
    id: 'theta',
    label: 'Theta',
    short: 'Lineer trend + SES kombinasyonu',
    description: 'M3/M4 forecasting yarışmalarında üst sıralarda yer alan klasik Theta yöntemi. Seriyi iki "theta line"a ayırır: theta=0 (lineer regresyon doğrusu) ve theta=2 (ham veri × 2 - regresyon). İkisini ayrı ayrı uzatıp ortalamayla birleştirir.',
    strength: 'Küçük örneklemde (24-36 ay) Seasonal Naive\'i sık yenen az sayıda yöntemden biri. Trend yakalama gücü iyi, mevsimsiz serilerde de çalışır.',
    weakness: 'Yıllık mevsimi açıkça modellemiyor — eğer mevsimsel pik çok belirginse HW\'den geri kalabilir.',
    whenToUse: 'Trend var ama mevsim deseni belirsiz/zayıf seriler. Yeni başlayan trader\'lar (kısa tarihçe) için iyi default.',
    formula: 'ŷ = (theta0_extrap + SES(theta2)) / 2',
  },
  {
    id: 'holtLin',
    label: "Holt's Linear",
    short: 'Trend, mevsimsiz (damped)',
    description: 'Çift üstel düzleme: seviye ve trend modellenir, mevsim modellenmez. Damped variant (φ < 1) trendin uzun vadede sönmesini sağlar.',
    strength: 'Trendli ama yıllık tekrarlayan deseni olmayan seriler için temiz. Damping uzun tahminlerde aşırı projeksiyonu engeller.',
    weakness: 'Mevsimsel pik varsa onu yakalayamaz — bakliyat hasadı, Ramazan gibi etkileri kaçırır.',
    whenToUse: 'B2C ürünler (FMCG, marka satışı) ve genel olarak mevsim deseni zayıf trader\'lar.',
    formula: 'ŷ_{t+h} = L_t + Σ φ^i · T_t',
  },
  {
    id: 'stl',
    label: 'STL+ETS (basit)',
    short: 'Klasik dekompozisyon',
    description: 'Seriyi trend (12-aylık merkezli MA), mevsimsel indeks ve residual\'a ayırır. Trend lineer regresyonla geleceğe taşınır, mevsim deseni tekrarlanır.',
    strength: 'Trend ve mevsimi görsel olarak ayrıştırabilirsin. Stabil seriler için iyi.',
    weakness: 'Outlier\'a dayanıksız — anomaliler dekompozisyonu boza. Outlier STL+ETS varyantı tercih edilir.',
    whenToUse: 'Sadece referans için bırakıldı. Genelde Outlier STL+ETS daha iyi.',
    formula: 'y_t = T_t + S_t + R_t  (additive)',
  },
  {
    id: 'snaive',
    label: 'Seasonal Naive',
    short: 'Geçen yıl aynı ay',
    description: '"Önümüzdeki Mayıs, geçen Mayıs gibi olur" varsayımı. m=12 ile her ay için bir önceki yılın aynı ayı tekrar edilir.',
    strength: 'Çok basit, zorla anlamlı bir baseline. Eğer diğer modeller bundan daha iyi çıkamıyorsa, modelimiz aslında bilgi katmıyor demektir.',
    weakness: 'Trend yok — büyüme veya küçülme trendi varsa düşük tahmin verir. **Tahmin = geçen yıl olduğu için YoY her zaman %0**.',
    whenToUse: 'Stabil mevsimsel ürünler — bakliyat, organik feed gibi yıldan yıla benzer akışlar. Her zaman karşılaştırma için referans.',
    formula: 'ŷ_{t+h} = y_{t+h-12}',
  },
  {
    id: 'croston',
    label: 'Croston',
    short: 'Lumpy / intermittent',
    description: 'Aralıklı/sıçramalı talep için özelleşmiş klasik Croston (1972). Talep miktarı (Z) ve sıfır-olmayan satışlar arası süre (P) ayrı üstel düzleme ile takip edilir, dönem başına tahmin Z/P olarak çıkar.',
    strength: 'Bazı aylarda satış olmayan trader\'lar için doğru olan tek model. HW veya naive bu seriler için resmen yanlış.',
    weakness: 'Yapısal olarak düz forecast verir — trend veya mevsim yakalayamaz. Düzenli serilerde HW\'den daima zayıf.',
    whenToUse: 'Vessel-temelli opportunistic trader\'lar (Mesopotamia FZE). ADI/CV² sınıflaması seriyi intermittent veya lumpy bulursa otomatik olarak yarışmaya girer.',
    formula: 'ŷ = Ẑ / P̂  (miktar / aralık)',
  },
  {
    id: 'crostonSba',
    label: 'Croston-SBA',
    short: 'Aralıklı talep, bias düzeltmeli',
    description: 'Syntetos-Boylan Approximation. Croston\'un Ẑ/P̂ kestirimi dönem başına talep için yapısal olarak YUKARI yönlü sapmalıdır (aralık dağılımının tersinin beklentisi, beklentinin tersine eşit değildir). SBA bunu (1 − α/2) katsayısıyla düzeltir.',
    strength: 'Aralıklı talep literatüründe klasik Croston\'a göre daha az sapmalı. Stok/hacim planlamasında sistematik fazla tahmini önler.',
    weakness: 'Düzeltme sabit katsayılı — talep aralıkları çok değişkense tam kalibre olmaz. Trend/mevsim yine yakalanmaz.',
    whenToUse: 'Croston\'un aday olduğu her seride yanına konur; hangisinin daha iyi olduğuna backtest karar verir.',
    formula: 'ŷ = (1 − α/2) · Ẑ / P̂',
  },
  {
    id: 'ma3',
    label: 'Moving Avg (3)',
    short: 'Son 3 ay ortalaması',
    description: 'Son 3 ayın aritmetik ortalaması, geleceğe sabit olarak taşınır. En basit hareketli ortalama.',
    strength: 'Çok kararlı — kısa vadeli gürültüye dayanıklı. Hızlı trend değişikliklerini takip eder.',
    weakness: 'Mevsimsel desen yok, trend yok — uzun vadede tüm forecast düz çizgi. Yıllık mevsimi tamamen kaçırır.',
    whenToUse: 'Sadece son durum referansı için. Eğer best fit olarak çıkıyorsa, seri tahmin edilemez kadar gürültülü demektir.',
    formula: 'ŷ_{t+h} = (y_{t-2} + y_{t-1} + y_t) / 3',
  },
  {
    id: 'ens',
    label: 'Kombinasyon',
    short: 'Modellerin medyanı',
    description: 'Yarışmaya giren tüm geçerli modellerin her ay için elementwise MEDYANI. Ortalama değil medyan: tek bir modelin patlaması (trend projeksiyonunun şişmesi, dekompozisyonun bozulması) sonucu sürüklemez. Aynı rolling-origin katmanları yeniden kullanıldığı için ek maliyeti yoktur ve metrikleri diğer modellerle bire bir karşılaştırılabilir.',
    strength: 'M4/M5 yarışmalarının en tutarlı bulgusu: basit kombinasyonlar tek model seçimini genellikle yener. Yanlış model seçme riskini dağıtır — hangi modelin kazandığı seriden seriye değişirken kombinasyon istikrarlı kalır.',
    weakness: 'Tek bir yorumlanabilir yapısı yoktur (\"trend şu, mevsim bu\" diyemezsin). Gerçekten bir model açık ara doğruysa onun kadar keskin olmaz.',
    whenToUse: 'Model sıralaması seriden seriye zıplıyorsa veya ilk üç model birbirine yakınsa güvenli varsayılan. En az 3 geçerli model gerektirir.',
    formula: 'ŷ_{t+h} = medyan(ŷ¹_{t+h}, …, ŷᵏ_{t+h})',
  },
];
