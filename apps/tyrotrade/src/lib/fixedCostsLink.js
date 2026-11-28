import { costCenterLabel } from "@/freight/data/costCenterLabels"
import { ENERGY_CENTERS } from "@/freight/lib/definitions/definitionsState"

/**
 * ═══════════════════════════════════════════════════════════════════════
 *  UYARIDAN SABİT GİDERLER'E GİDEN BAĞLANTI — tek tarif (2026-09-21)
 * ═══════════════════════════════════════════════════════════════════════
 *
 * İstek: *"dashboardda ve mailde 'open in fixed cost' butonu var ya, ona
 * tıklayınca sadece aşanları açabilir mi, filtreli gelecek gibi düşün."*
 *
 * ÜÇ yüzey aynı düğmeyi çiziyor — Bildirimler sayfası, girişte açılan
 * pencere ve uyarı postası — ve üçü de bu fonksiyondan geçer. Kopyalansaydı
 * biri güncellenmediğinde aynı düğme iki farklı sayfayı açardı.
 *
 * ── ⚠️ `period` DE TAŞINIR, YALNIZ `over` YETMEZ ──────────────────────
 *
 * Uyarı motoru ayın ilk 7 gününde GEÇEN ayı anlatıyor (`alertMonthRange`),
 * Sabit Giderler ise İÇİNDE BULUNULAN ayla açılıyor — CLAUDE.md bu
 * ayrışmayı zaten yazıyor. Dönem taşınmasaydı o günlerde bağlantı BAŞKA
 * bir ayın aşımlarını süzer ve kullanıcı uyarıda gördüğü merkezleri
 * listede bulamazdı; özellik "çalışmıyor" diye okunurdu.
 *
 * ── ⚠️ ADRES OKUNABİLİR KALIR ────────────────────────────────────────
 *
 * `?over=1&period=2026-09` — postaya giren bir adres okunuyor ve
 * paylaşılıyor. Merkez adlarını tek tek adrese yazmak (`?centers=A|B`) da
 * mümkündü ve REDDEDİLDİ: uyarı anlık görüntüsü 6 saate kadar bayat
 * olabiliyor, sayfa ise canlı hesaplıyor — adrese çivilenmiş bir liste,
 * o arada aşıma giren merkezi GİZLER ya da aşımdan çıkanı gösterirdi.
 * `over=1` sayfanın KENDİ hükmünü (`isOverspent`) çalıştırır, yani liste
 * her zaman ekrandaki kırmızı satırlarla aynıdır.
 */

/** Sabit Giderler'in iki adresi: Trade ve tyro Energy (Energy merkezleri yalnız orada raporlanır). */
const BASE = { trade: "/fixed-costs", energy: "/energy/fixed-costs" }

/** Sabit Giderler sayfasında mı: aşım uyarısı orada ne tarar ne açılır, sayfa kendi sorgusuna odaklanır. */
export function isFixedCostsPath(pathname = "") {
  return Object.values(BASE).some((p) => pathname === p || pathname.startsWith(`${p}/`))
}

/** @param {"trade"|"energy"} [section] */
export function fixedCostsBasePath(section = "trade") {
  return BASE[section] ?? BASE.trade
}

/**
 * @param {string} [period] "YYYY-AA" — uyarının dönemi.
 * @param {"trade"|"energy"} [section] uyarının merkezinin bölümü (`alertSection`).
 */
export function fixedCostsOverspentPath(period, section = "trade") {
  const qs = new URLSearchParams({ over: "1" });
  // Bozuk/eksik dönem sessizce atlanır: sayfa kendi varsayılan ayıyla
  // açılır ve süzgeç yine çalışır — yarım bir bağlantı, düşen bir
  // bağlantıdan iyidir.
  if (/^\d{4}-\d{2}$/.test(String(period ?? ""))) qs.set("period", period)
  return `${fixedCostsBasePath(section)}?${qs.toString()}`
}

/**
 * Uyarının merkezi hangi bölümde raporlanıyor? Tanımlar'da "tyro Energy bölümünde" işaretli merkez
 * yalnız tyro Energy'de görünür (Trade onu düşer), öteki Trade'de. `subject` kanonik ad.
 */
export function alertSection(subject) {
  for (const raw of ENERGY_CENTERS) if (costCenterLabel(raw) === subject) return "energy"
  return "trade"
}

/**
 * Uyarının ekrandaki merkez adı. İki bölümde de olan merkezin (TUSA'nın HQ - SHARED COSTS'u)
 * tyro Energy uyarısı Trade'deki aynı adlı uyarıdan ayrılsın diye bölüm adı eklenir; Energy
 * merkezinin adı zaten tek bölümü anlatır.
 */
export function alertCenterName(alert) {
  const shared = alert.section === "energy" && alertSection(alert.subject) !== "energy"
  return shared ? `${alert.subject} · tyro Energy` : alert.subject
}

/**
 * Uyarı listesinin Sabit Giderler bağlantıları, bölüm başına bir, Trade önce. Tek bölümse etiket
 * "Sabit Giderler'de aç"; ikisi birden varsa "tyro Trade'de aç" ve "tyro Energy'de aç". `canOpen(section)`
 * verilirse kişinin açamadığı bölümün bağlantısı düşer. Ekran, panel, sayfa ve posta bunu okur.
 */
export function overspentLinks(items, period, canOpen = () => true) {
  // Uyarı bölümünü taşır (`section`); eski kayıtta yoksa merkezden çıkarılır.
  const present = new Set(items.map((a) => a.section ?? alertSection(a.subject)))
  const sections = ["trade", "energy"].filter((s) => present.has(s) && canOpen(s))
  const mixed = sections.length > 1
  return sections.map((section) => ({
    section,
    path: fixedCostsOverspentPath(period, section),
    labelKey: !mixed ? "alerts.open" : section === "energy" ? "alerts.openEnergy" : "alerts.openTrade",
  }))
}
