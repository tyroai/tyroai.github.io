/**
 * ═══════════════════════════════════════════════════════════════════════
 *  YENİLİKLER — kayıtlar Dataverse'te (`tyro_News`), burada yalnız KURALLAR
 * ═══════════════════════════════════════════════════════════════════════
 *
 * 2026-11-12'ye kadar 159 kayıt bu dosyadaydı ve giriş yapmadan indirilebilen pakete giriyordu
 * (78 cümlede tutar, proje ve fiş numarası). Artık TYRO ortamındaki `tyro_News` tablosunda
 * duruyorlar ve giriş yapmış kullanıcının belirteciyle okunuyorlar (`src/lib/newsStore.js`).
 * Tablo TYRO uygulamalarının ortak tablosu: her satır bir uygulamaya ait (`tyro_App`), bu
 * uygulama yalnız `tyroTrade` satırlarını okur.
 *
 * Kayıt yazmak: `/yenilikler-kaydi` (tabloya satır + commit mesajında `Yenilikler: <kimlik>`).
 *
 * Kaydın uygulamadaki şekli (eski dosyadakiyle AYNI — üç yüzey değişmedi):
 *
 *   id        `tyro_Key` — sabit, "YYYY-AA-GG-kısa-ad". Görüldü işareti buna bakıyor:
 *             YAYINLANDIKTAN SONRA DEĞİŞTİRME, değiştirmek herkese okunmamış gibi gösterir.
 *   date      `tyro_Date` — kayıt bu günden itibaren görünür (kullanıcının YEREL günü).
 *   kind      `tyro_Kind` — "feature" (Yeni) | "improvement" (İyileştirme) | "fix" (Düzeltme)
 *   title     `tyro_Name` / `tyro_TitleEn`
 *   body      `tyro_BodyTr` / `tyro_BodyEn` — tek başına anlamlı bir-iki cümle
 *   points    `tyro_PointsTr` / `tyro_PointsEn` — her satır bir madde (yalnız sayfada)
 *   notify    `tyro_Notify` — PENCEREYİ AÇAN TEK ŞEY; yalnız işi kesmeye değecek yenilikte
 *   audience  `tyro_AdminsOnly` → "admins"
 *   route     `tyro_Route` — o rotayı açamayan kaydı GÖRMEZ
 *   to        `tyro_Link` — "git bak" bağlantısı
 *
 * Sıra: tarih yeniden eskiye, aynı günde tabloya sonra giren önce (`createdon`).
 */

/** `tyro_App` seçeneği: tyroTrade. Diğer uygulamalar 492150001… (tyroAI, tyroStrategy, tyroSign, tyroForecast). */
export const NEWS_APP_TRADE = 492150000

const KIND_BY_VALUE = { 492150000: "feature", 492150001: "improvement", 492150002: "fix" }

export const NEWS_COLUMNS = [
  "tyro_key", "tyro_date", "tyro_kind", "tyro_name", "tyro_titleen", "tyro_bodytr", "tyro_bodyen",
  "tyro_pointstr", "tyro_pointsen", "tyro_notify", "tyro_adminsonly", "tyro_route", "tyro_link", "createdon",
]

const lines = (text) => String(text ?? "").split(/\r?\n/).map((s) => s.trim()).filter(Boolean)

/** Tablo satırı → kayıt. Maddeler satır satır eşlenir; bir dilde eksik madde öteki dile düşer. */
export function newsRowToEntry(row) {
  const tr = lines(row.tyro_pointstr)
  const en = lines(row.tyro_pointsen)
  const points = Array.from({ length: Math.max(tr.length, en.length) }, (_, i) => ({
    tr: tr[i] ?? en[i],
    en: en[i] ?? tr[i],
  }))
  const entry = {
    id: row.tyro_key,
    date: String(row.tyro_date ?? "").slice(0, 10),
    kind: KIND_BY_VALUE[row.tyro_kind] ?? "improvement",
    title: { tr: row.tyro_name ?? "", en: row.tyro_titleen || row.tyro_name || "" },
    body: { tr: row.tyro_bodytr ?? "", en: row.tyro_bodyen || row.tyro_bodytr || "" },
    createdOn: row.createdon ?? "",
  }
  if (points.length) entry.points = points
  if (row.tyro_notify) entry.notify = true
  if (row.tyro_adminsonly) entry.audience = "admins"
  if (row.tyro_route) entry.route = row.tyro_route
  if (row.tyro_link) entry.to = row.tyro_link
  return entry
}

/**
 * ⚠️ **TARİHİ GELMEMİŞ KAYIT GÖRÜNMEZ**: kayıt `date` gününden itibaren — kullanıcının YEREL
 * takvim gününe göre — listeye girer; o güne kadar sayfa · pencere · kart · sayaç hiçbiri onu
 * görmez. ⚠️ Gün YEREL parçalardan kurulur; `toISOString()` UTC'ye çevirip TR'de gece yarısından
 * sonra günü BİR GERİ kaydırırdı.
 */
export function localToday() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
}

/** Tarihi gelmiş kayıtlar, yeniden eskiye (aynı günde sonra yazılan önce). */
export function publishedEntries(entries, today = localToday()) {
  return entries
    .filter((e) => e.id && e.date && e.date <= today)
    .sort((a, b) => b.date.localeCompare(a.date) || String(b.createdOn).localeCompare(String(a.createdOn)))
}

/** En yeni kaydın kimliği — ilk ziyarette görüldü işareti buna kurulur. */
export function latestEntryId(entries) {
  return entries[0]?.id ?? null
}

/**
 * Bu kullanıcının GÖREBİLECEĞİ kayıtlar.
 *
 * İki kapı: `audience: "admins"` ve `route` (o rotayı açamayan kaydı görmez — açamadığı bir
 * sayfanın yeniliğini okumak, olmayan bir şeyi vaat etmek olurdu).
 *
 * ⚠️ **DÜZELTME KAYITLARI YALNIZ SAYFADA VE YALNIZ YÖNETİCİDE**: pencere bir KESİNTİdir ve kart sol
 * menüde sürekli göz önünde; ikisi de haber taşımalı. Rakamı ya da davranışı değiştiren iş
 * `improvement`tır, `fix` yalnızca "bozuktu, düzeldi" olanlardır. ⚠️ **SAYAÇ DA BU SÜZGEÇTEN
 * GEÇER** (`surface: "page"`): açılamayan bir rozet, göstergeyi bir süre sonra görünmez kılar.
 */
export function visibleEntries(entries, { isAdmin = false, canOpen = () => true, surface = "page" } = {}) {
  return entries.filter((e) => {
    if (e.audience === "admins" && !isAdmin) return false
    if (e.route && !canOpen(e.route)) return false
    if (e.kind === "fix" && (!isAdmin || surface !== "page")) return false
    return true
  })
}

/**
 * `seenId`den SONRAKİ kayıtlar (dizi yeniden eskiye sıralı).
 *
 * `seenId` listede yoksa (kayıt silinmiş ya da kimlik değişmiş) HİÇBİR kayıt yeni sayılmaz:
 * bilinmeyen bir işaretle "hepsi yeni" demek, kullanıcıya okuduğu her şeyi bir daha göstermek olurdu.
 */
export function entriesSince(seenId, entries) {
  if (!seenId) return []
  const at = entries.findIndex((e) => e.id === seenId)
  return at === -1 ? [] : entries.slice(0, at)
}
