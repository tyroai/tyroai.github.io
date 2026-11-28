/**
 * Sidebar'daki YENİLİKLER KARTININ görünümü — kişisel bir tercih.
 *
 * Kart 2026-09-10'da istek üzerine geldi: sidebar'ın alt şeridindeki
 * "Yenilikler" düğmesi ve rozeti bir KARTA dönüştü — son yenilikler orada
 * sayfalanarak okunur, tam liste bir tık ötede. İKİ görünüm var, ikisi de
 * kullanıcının verdiği HTML tasarımların uyarlaması; hangisinin çizileceğini
 * kişi Profilim → Tercihler'den seçer.
 *
 * ⚠️ **`navy` (Derin Gradyan) 2026-09-11 AKŞAMI SİLİNDİ** (istek: "deep
 * gradient kartını kaldır, gerek yok artık") — Lansman özgün HTML'in
 * birebir hâli olunca sadeleştirilmiş yorumu gereksizleşti. İki görünüm
 * kaldı: Lansman · AI Hub.
 *
 * ⚠️ **`hub` (Akıllı Çip) VE `glacier` (Buz Camı) 2026-09-11'DE SİLİNDİ**
 * (istek üzerine: "smart chip ve frosted glass tasarımlarını kaldır").
 * `hub`, "AI Hub" HTML'inin serbest bir uyarlamasıydı; yerine aynı dosyanın
 * BİREBİR hâli `aihub` geldi — yeni kimlik, çünkü aynı kimliği yeni bir
 * tasarıma vermek, eski tercihi taşıyan tarayıcıda seçimi sessizce
 * değiştirmek olurdu. Eski kimlikler `VALID`den düştü → varsayılana döner.
 *
 * ⚠️ **DÖRDÜNCÜ BİR GÖRÜNÜM VARDI VE SİLİNDİ** (`aero`, 2026-09-11, istek
 * üzerine: "aero güzel olmamış istemiyorum sil"). Bizim Apple/iOS yorumumuzdu
 * ve tasarım turunda üç hakemin üçü de onu seçmişti — ama sahada beğenilmedi.
 * Kimlik listeden düştüğü için eski tercihi taşıyan tarayıcılar sessizce
 * varsayılana döner (`VALID` kontrolü).
 *
 * ⚠️ **İKİSİ DE AYNI VERİYİ GÖSTERİR.** Görünüm değişir, içerik değişmez:
 * aynı kayıtlar, aynı sıra, aynı okunmamış sayısı. Bir görünümün "daha az"
 * göstermesi bir tercih değil bir kusur olurdu.
 *
 * ⚠️ **KİMLİKLER DEPOLAMA DEĞERİDİR — YAYINDAN SONRA DEĞİŞTİRİLMEZ.**
 * Değiştirmek herkesi varsayılana geri düşürür. Görünen adlar sözlükte
 * (`whatsNew.card.style.<id>`), kimlik burada.
 *
 * Kapsam BU TARAYICI (tema · palet · dil ile aynı sınıf): başka cihazda
 * yeniden seçilir. Tercihler kartı bunu zaten yazıyor.
 *
 * `useSyncExternalStore` deseni: durum React'in dışında (localStorage),
 * iki tüketici var (sidebar kartı + Tercihler seçicisi) ve bir sağlayıcı
 * açmak tek bir string için fazla — `useOnline` / `chatBus` ile aynı karar.
 */
const STORAGE_KEY = "tyrotrade-whatsnew-card-v1"
const EVENT = "tyrotrade:whatsnew-card"

/**
 * Sıra = Tercihler'deki sıra.
 *
 * ⚠️ **SON İKİSİ TEK BİR TASARIMIN İKİ RENGİ** (2026-09-11'de üçtü):
 * `speakinglight` temayı izleyen açık kabuk, `speakinggravity` palet-baskın
 * koyu kabuk. İkisi de `SpeakingCore`dan çizilir — ayrı bileşen yazılmadı,
 * çünkü bir düzeltme ikiye bölünürdü. Sıra bilinçli: aile yan yana duruyor.
 *
 * ⚠️ **`speaking` (Ses — ÖZGÜN KOYU KART) 2026-09-13'TE SİLİNDİ** (istek
 * üzerine: *"voice kartını kaldır, voice light ve voice gravity kalsın"*).
 * Kullanıcının verdiği React paketinin birebir hâliydi ve iki türevi
 * çıktıktan sonra üçü de aynı kompozisyonu çiziyordu; ayrımı yalnız renkti.
 * `SpeakingCard.jsx` sarmalayıcısı da silindi — gövde (`SpeakingCore`)
 * ve ölçüler (`SpeakingCard.css`) DURUYOR, ikisi de kalan iki görünümün
 * ortak tabanı. Kimlik `VALID`den düştüğü için o tercihi taşıyan tarayıcı
 * sessizce varsayılana (`speakinglight`) döner.
 */
/**
 * ⚠️ **`drop` (Lansman) VE `aihub` (AI Hub) 2026-09-15'TE SİLİNDİ** (istek
 * üzerine: *"drop ve ai hub whats new kartlarını kaldır"*). İkisi de
 * kullanıcının verdiği HTML/React dosyalarının birebir portlarıydı; `aero`,
 * `hub`, `glacier` ve `speaking` ile aynı yoldan gittiler. Kimlikler
 * `VALID`den düştüğü için o tercihi taşıyan tarayıcı sessizce varsayılana
 * (`speakinggravity`) döner.
 *
 * Birlikte silinenler: `DropCard.jsx`, `AiHubCard.jsx`, `AiHubCard.css` ve
 * İKİSİNİN PAYLAŞTIĞI `cardCopy.css` — sonuncusunun başka tüketicisi YOKTU
 * (`SpeakingCore` onu bilinçli olarak kullanmıyor, Palantir'in kendi CSS'i
 * var). `TitleTooltip.jsx` DURUYOR: Palantir de çağırıyor.
 *
 * ⚠️ **BİR GÖRÜNÜMÜN LİSTEDEN DÜŞMESİ CHANGELOG'A YAZILMAZ** — deponun
 * 2026-09-13'te yazılmış kuralı: kalan seçenekler yerinde, iş akışı aynı,
 * seçimi silinen kişi zaten yerine geçeni görüyor.
 *
 * ⚠️ **YAN KAZANÇ: "BÜYÜTME TEK YÖNLÜ" SINIRI KALKTI.** Küçült düğmesi
 * yalnız `WHATS_NEW_MINIMIZABLE_STYLES`te olan görünümlerde vardı ve Lansman
 * ile AI Hub o listede değildi — o ikisini seçen kişi mini karttan büyütüp
 * bir daha küçültemiyordu. Bugün kalan ÜÇ görünümÜN ÜÇÜ DE küçültülebilir,
 * yani gidiş-dönüş her yerde tam.
 */
/**
 * ⚠️ **`palantir` SONDA VE YENİ BİR AİLE** (2026-09-15, istek üzerine:
 * *"şunu yeni bir whats new card olarak tasarla adı palantir olsun"*).
 * Kullanıcının verdiği Orbkit paketinin kartı; küresi ise üç turdan sonra
 * uygulamanın KENDİ MASKOTU (ayrıntı `PalantirCard.jsx`in başında).
 */
export const WHATS_NEW_CARD_STYLES = ["speakinglight", "speakinggravity", "palantir"]

/**
 * Görünüm başına ÖLÇÜLEN kart yüksekliği (gerçek render, TR, 224px) — iskelet
 * ve Tercihler'deki önizleme çerçevesi bunu okur. Burada duruyor çünkü
 * tüketicilerinden biri (`SidebarWhatsNew`) giriş paketinde ve kartın tembel
 * parçasını indirmeden doğru boyda yer tutmak zorunda: Ses ailesi 268,
 * Palantir 273px'lik bir boşluk — biri ötekinin yerini tutsa katalog inince
 * sidebar ZIPLARDI. Kart şekil değiştirirse yeniden ölçülür.
 */
/**
 * TELEFONUN MİNİ KARTININ ölçülen boyu (`MiniCard`, 390px sheet).
 *
 * ⚠️ Görünümden BAĞIMSIZ tek bir sayı: mini kart beş görünümün hiçbirini
 * taklit etmiyor, kendi yatay kompozisyonu (gerekçe `MiniCard.jsx`te).
 * İskelet bunu okur — kart inince sidebar zıplamasın.
 */
export const WHATS_NEW_MINI_HEIGHT_PX = 71

export const WHATS_NEW_CARD_HEIGHT_PX = {
  speakinglight: 268,
  speakinggravity: 268,
  palantir: 273,
}

/**
 * ⚠️ VARSAYILAN HER ZAMAN KULLANICININ SEÇİMİDİR, benim tahminim değil.
 * Yol: `hub` (tahmin — "ilk verilen tasarım") → `navy` (2026-09-11, istek) →
 * `drop` (aynı gün: "bunu yaptıktan sonra drop varsayılan olsun") →
 * `aihub` ("varsayılan whats new kartı AI Hub olsun") →
 * `speaking` (aynı gün, istek: "bu son kartı varsayılan yap") →
 * `speakinglight` (aynı gün, istek: "voice light kart tasarımını default yap") →
 * `speakinggravity` (2026-09-14, istek: "voice gravity varsayılan olsun").
 *
 * ⚠️ **VARSAYILAN KART 268px.** Ses ailesinin ikisi de aynı boyda (Palantir
 * 273); Mac'te sidebar'a kalan yer ~247px olduğu için
 * bu görünümler seçiliyken sol menü bir miktar kayar. Bilinen ve KABUL EDİLMİŞ
 * bedel — kullanıcı sıkıştırmayı iki kez reddetti, görüntüyü seçti.
 * Sığdırmak yeniden istenirse yapılacak şey kartı SIKIŞTIRMAK DEĞİL,
 * nav'ın boyunu ya da kartın yerini tartışmaktır.
 *
 * ⚠️ **VARSAYILAN KART ANİMASYONLU.** Bugünkü varsayılan (`speakinggravity`)
 * ayrıca PALET-BASKIN KOYU bir kabuk taşıyor, yani temayı İZLEMİYOR: açık
 * temada da koyu duruyor. (Bir tur `speakinglight` varsayılandı ve o temayı
 * izleyen tek karttı; 2026-09-14'te istek üzerine değişti.) Dört kapısı var
 * (azaltılmış hareket · sekme gizli · görüş alanı dışı · duraklat düğmesi),
 * yani boşta boyama yapmıyor; yine de varsayılanı animasyonlu bir karta
 * çevirmek bilinçli bir karar ve kullanıcınındır.
 *
 * ⚠️ Değişiklik YALNIZ hiç seçim yapmamış tarayıcıyı etkiler: bu modül
 * varsayılanı depoya YAZMIYOR (`readWhatsNewCardStyle` yalnız okuyor), yani
 * "seçmedim" ile "seçtim" ayrımı korunuyor ve paletteki gibi bir
 * `defaultsMigration` turuna gerek yok.
 */
export const DEFAULT_WHATS_NEW_CARD_STYLE = "speakinggravity"

const VALID = new Set(WHATS_NEW_CARD_STYLES)

export function readWhatsNewCardStyle() {
  if (typeof window === "undefined") return DEFAULT_WHATS_NEW_CARD_STYLE
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    return raw && VALID.has(raw) ? raw : DEFAULT_WHATS_NEW_CARD_STYLE
  } catch {
    return DEFAULT_WHATS_NEW_CARD_STYLE
  }
}

export function writeWhatsNewCardStyle(id) {
  if (typeof window === "undefined") return
  const next = VALID.has(id) ? id : DEFAULT_WHATS_NEW_CARD_STYLE
  try {
    window.localStorage.setItem(STORAGE_KEY, next)
  } catch {
    // Depolama kapalı: seçim bu oturumda görünür, yenilemede varsayılana
    // döner. Sessiz kalmak doğru — "tercihin kaydedilemedi" ikinci bir
    // uyarı olurdu.
  }
  // Aynı sekmedeki öteki tüketici `storage` olayını GÖRMEZ (o yalnız başka
  // sekmeleri haberdar eder) — uygulama içi olay şart.
  window.dispatchEvent(new Event(EVENT))
}

export function subscribeWhatsNewCardStyle(callback) {
  window.addEventListener(EVENT, callback)
  window.addEventListener("storage", callback)
  return () => {
    window.removeEventListener(EVENT, callback)
    window.removeEventListener("storage", callback)
  }
}

/**
 * ═══════════════════════════════════════════════════════════════════════
 *  KART KÜÇÜLTÜLMÜŞ MÜ — masaüstünde kişinin açıp kapattığı bir tercih
 * ═══════════════════════════════════════════════════════════════════════
 *
 * 2026-09-13, istek üzerine: *"PC'de yani daha büyük ekranlarda sidebardaki
 * 3 voice kartında sağ üstte duraklatma butonu yerine minimize butonu olsun;
 * ona tıkladığımızda mini yenilik kartına dönüşsün, maximize butonuna
 * tıkladığımızda yine eski hâline dönsün ve bunu localStorage hatırlasın.*"
 *
 * ⚠️ **BAYRAK GÖRÜNÜMDEN BAĞIMSIZ.** Küçültülmüş hâl beş görünümün hiçbirini
 * taklit etmiyor, telefonun MİNİ KARTININ ta kendisi — yani "küçült" bir
 * altıncı tasarım açmıyor, var olanı ikinci bir yerde kullanıyor. Bu yüzden
 * bayrak da görünüm kimliğinden ayrı bir anahtarda: kişi görünüm değiştirse
 * bile küçültülmüş kaldığı yerde kalır.
 *
 * ⚠️ **DÜĞME YALNIZ SES AİLESİNDE, BAYRAK HER GÖRÜNÜMDE GEÇERLİ.** İstek üç
 * Ses kartı içindi ve düğme oraya kondu (Lansman ile AI Hub'ın zaten
 * duraklatma düğmesi yok, dolayısıyla yeri de yok). Sonucu bilinçli: Ses
 * kartıyla küçülten kişi Tercihler'den Lansman'a geçerse mini kartı ve
 * BÜYÜT düğmesini görmeye devam eder — büyüttüğünde Lansman'a döner.
 * Kapıyı bayrağa değil DÜĞMEYE koymak, kişiyi büyütemediği bir durumda
 * bırakmamanın tek yolu.
 *
 * ⚠️ **TELEFONDA BAYRAĞA HİÇ BAKILMAZ.** Orada kart zaten mini; bayrağı
 * okumak, telefonda hiç gösterilmemiş bir düğmenin masaüstünde bıraktığı
 * izi telefona taşımak olurdu (ve "büyüt" düğmesi orada yok).
 */
/**
 * ⚠️ **KÜÇÜLTME SES AİLESİNDE VE PALANTIR'DA.** Düğme onların sağ üst
 * yuvasında yaşıyor; Lansman ile AI Hub'ın öyle bir yuvası yok ve istek de
 * o iki kart için gelmedi. Palantir'de yuva KAYNAĞIN KENDİSİNDE vardı
 * (kartın kendi küçült düğmesi) — uygulamanın bayrağına bağlandı, yani
 * mini varsayılanından çıkışı o kart için de tek yönlü değil. Liste burada duruyor çünkü İKİ yer okuyor:
 * `SidebarWhatsNew` (telefonda BÜYÜT düğmesini çizer mi) ve `WhatsNewCard`
 * (karta `onMinimize` verir mi).
 */
export const WHATS_NEW_MINIMIZABLE_STYLES = ["speakinglight", "speakinggravity", "palantir"]

export function canMinimizeWhatsNewCard(id) {
  return WHATS_NEW_MINIMIZABLE_STYLES.includes(id)
}

/**
 * ⚠️ **İKİ YÜZEY, İKİ ANAHTAR — VE 2026-09-14'TEN BERİ AYNI VARSAYILAN.**
 * Telefon 2026-09-13'te küçültülmüş açılmaya başladı; masaüstü ertesi gün
 * istek üzerine ona katıldı (*"sidebar'daki Yenilikler kartı varsayılan
 * mini hâlde gelsin"*). Yani bugün İKİSİ DE `true`.
 *
 * ⚠️ **AYNI DEĞER OLMASI ANAHTARLARI BİRLEŞTİRMEZ.** İkisinin BUGÜN
 * eşitlenmesi bir tesadüf, bir kural değil: kararlar bağımsız — dar bir
 * ekranda küçük istemek, geniş ekranda da küçük istemek demek değil ve
 * bir gün yine ayrışabilirler. Birleştirmenin ölçülmüş bedeli de duruyor:
 * tek anahtarda masaüstünde BÜYÜT'e basan kişi `"0"` yazar ve o değer
 * telefonda da "büyüt" diye okunurdu.
 *
 * ⚠️ **MASAÜSTÜNDE BÜYÜTME KOŞULSUZ VE ŞART.** Küçült düğmesi yalnız Ses
 * ailesinde; varsayılan küçültülmüş olunca Lansman ya da AI Hub seçen kişi
 * o düğmeyi HİÇ görmeyecek, yani mini karttaki BÜYÜT tek çıkış kapısı
 * (`SidebarWhatsNew`: `!isMobile || canMinimize`). Kapı kapanırsa kart o
 * iki görünümde kalıcı olarak mini kalır.
 */
const MINIMIZED_KEY = {
  desktop: "tyrotrade-whatsnew-minimized-v1",
  mobile: "tyrotrade-whatsnew-minimized-mobile-v1",
}
const MINIMIZED_DEFAULT = { desktop: true, mobile: true }
const MINIMIZED_EVENT = "tyrotrade:whatsnew-minimized"

export function readWhatsNewMinimized(surface = "desktop") {
  const fallback = MINIMIZED_DEFAULT[surface] ?? false
  if (typeof window === "undefined") return fallback
  try {
    const raw = window.localStorage.getItem(MINIMIZED_KEY[surface])
    // ⚠️ `null` ile `"0"` AYRI: birincisi "hiç seçmedim" (yüzeyin
    // varsayılanı), ikincisi "büyüt dedim". Boolean'a düz çevirmek
    // telefonun varsayılanını ilk yazmada yok ederdi.
    return raw === null ? fallback : raw === "1"
  } catch {
    return fallback
  }
}

export function writeWhatsNewMinimized(surface, value) {
  if (typeof window === "undefined") return
  try {
    // "0" YAZILIR, anahtar SİLİNMEZ: büyütmek de bir seçimdir ve telefonda
    // silmek onu varsayılana (küçültülmüş) geri döndürürdü.
    window.localStorage.setItem(MINIMIZED_KEY[surface], value ? "1" : "0")
  } catch {
    // Depolama kapalı: seçim bu oturumda görünür, yenilemede geri döner.
  }
  // Aynı sekmedeki tüketici `storage` olayını GÖRMEZ — uygulama içi olay şart.
  window.dispatchEvent(new Event(MINIMIZED_EVENT))
}

export function subscribeWhatsNewMinimized(callback) {
  window.addEventListener(MINIMIZED_EVENT, callback)
  window.addEventListener("storage", callback)
  return () => {
    window.removeEventListener(MINIMIZED_EVENT, callback)
    window.removeEventListener("storage", callback)
  }
}
