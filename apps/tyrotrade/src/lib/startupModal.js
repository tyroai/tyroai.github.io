/**
 * ═══════════════════════════════════════════════════════════════════════
 *  GİRİŞTE TEK PENCERE — sıra beyan edilmiştir, JSX satır sırası değil
 * ═══════════════════════════════════════════════════════════════════════
 *
 * Girişte iki aday var: UYARILAR ve YENİLİKLER. İkisi de aynı anda açılırsa
 * kullanıcı ikisini de okumaz; arka arkaya açılırsa pencereyi refleksle
 * kapatmayı öğrenir ve bir sonraki GERÇEK haber de o refleksle kaçar.
 *
 * ⚠️ **SIRA GÖRÜNMEZ BİR SATIR SIRASINA BIRAKILMAZ.** Bugün hangi pencerenin
 * açılacağını `DashboardLayout`taki JSX sırası ve `lazy()`nin ne zaman
 * çözüldüğü belirlerdi — ikisi de kimsenin okumadığı, sessizce değişebilen
 * kurallar. Sıra burada, tek satırda yazılı.
 *
 * ⚠️ **KARAR SENKRONDUR.** Uyarının verisi ~2-4 sn'lik bir fiş taramasından
 * geliyor; pencere onu bekleseydi kullanıcı girişten saniyeler SONRA,
 * çoktan çalışmaya başlamışken kesilirdi. Bu yüzden uyarı adaylığını
 * DİSKTEKİ ÖZETTEN bildirir (tek `getItem`), tıpkı Yenilikler'in kendi
 * işaretini okuduğu gibi. İkisi de aynı tikte karar verir, yarış yok.
 *
 * ⚠️ **KAYBEDEN HİÇBİR ŞEY YAZMAZ.** `WhatsNewDialog` "görüldü" işaretini
 * pencereyi AÇMAYA KARAR VERDİĞİ anda yazıyordu; sırayı kaybederse o
 * kullanıcının okunmamış TÜM yenilikleri geri dönüşsüz okundu olurdu.
 * Bu yüzden slot talebi, gösterme ve işaretleme kararının HEMEN ÖNÜNDE
 * yapılır ve kaybeden `return` eder.
 */
const ORDER = ["alerts", "whats-new"]

/**
 * Adaylık RENDER FAZINDA bildirilir, efektte değil.
 *
 * ⚠️ **BU, SIRAYI JSX'TEN KURTARAN ŞEY.** React önce bütün kardeşleri
 * RENDER eder, sonra efektleri koşturur. Yani yüksek öncelikli aday
 * kendini render'ında bildirirse, düşük öncelikli olanın EFEKTİ onu her
 * durumda görür — `lazy()`nin hangisini önce çözdüğü, JSX'te hangisinin
 * üstte yazıldığı fark etmez. Bu bilgi olmadan tek çare "ilk talep eden
 * kazanır" olurdu ve o, görünmez bir satır sırasını kural yapardı.
 */
const SLOT_FREED = "tyrotrade:startup-slot"

const candidates = new Set()
let claimed = false

export function declareStartupCandidate(id, isCandidate) {
  if (isCandidate) candidates.add(id)
  else candidates.delete(id)
}

/**
 * Slotu AL — yükleme başına yalnız bir kez `true` döner.
 *
 * Talep eden, kendisinden DAHA ÖNCELİKLİ bir aday varsa kaybeder. Kaybeden
 * HİÇBİR ŞEY yazmamalı: `WhatsNewDialog` "görüldü" işaretini pencereyi
 * açmaya karar verdiği anda yazıyordu ve sırayı kaybetmiş bir pencerenin
 * işaret yazması, kullanıcının hiç görmediği yenilikleri geri dönüşsüz
 * okundu yapardı.
 */
export function claimStartupModal(id) {
  if (claimed) return false
  const mine = ORDER.indexOf(id)
  if (mine < 0) return false
  for (let i = 0; i < mine; i += 1) {
    if (candidates.has(ORDER[i])) return false
  }
  claimed = true
  return true
}

/**
 * Slotu BIRAK — açılan pencere kapandığında çağrılır.
 *
 * ⚠️ **GEÇ GELEN ADAY İÇİN VAR.** Uyarı özeti girişten saniyeler sonra
 * yazılıyor; o ana kadar Yenilikler slotu almış ve kullanıcı onu kapatmış
 * olabilir. Bırakmasaydık uyarı o yüklemede bir daha ASLA açılamazdı ve
 * sahada ölçülen "üç girişte de göremedim" tam olarak buydu.
 *
 * ⚠️ Bu, iki pencerenin AYNI ANDA açılmasına yol açmaz: `claimed` yalnız
 * açık pencere kapandığında düşer, yani her an en fazla biri açıktır.
 */
export function releaseStartupModal() {
  if (!claimed) return
  claimed = false
  // ⚠️ Olay ŞART: geç gelen aday, slot boşaldığı anı başka türlü
  // öğrenemez. Kendi olayı geldiğinde slot doluysa vazgeçiyor ve bir daha
  // hiç denemiyordu.
  if (typeof window !== "undefined") window.dispatchEvent(new Event(SLOT_FREED))
}

/** Slot boşaldı olayının adı — geç gelen aday bunu dinler. */
export { SLOT_FREED }

/** Yalnız testler ve izole harness için. */
export function __resetStartupModal() {
  candidates.clear()
  claimed = false
}
