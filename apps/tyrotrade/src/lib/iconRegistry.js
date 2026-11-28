/**
 * Katalog ikonları — Dataverse'ten ADIYLA gelen ikonu çizilebilir veriye çevirir.
 *
 * Buradaki tek kural şu: **paketin tamamı bundle'a girmez.** Eskiden bu dosya
 * `import * as HugeIcons from "@hugeicons/core-free-icons"` diyordu ve o tek
 * satır 12.920 ikonun tamamını — ölçüldü: ~5 MB, ana chunk'ın üçte ikisi —
 * uygulamanın giriş paketine koyuyordu. Katalogda kullanılan ikon sayısı ise
 * ölçüldüğünde 11'di (`tyro_launcherapp`, 2026-08-20).
 *
 * Bu yüzden iki kademe var:
 *
 * 1. `REGISTRY` — katalogda BUGÜN geçen adlar, tek tek import edilir. Bir ikon
 *    modülü ~1 KB; on dört tanesi 14 KB eder, 5 MB değil.
 * 2. Tanınmayan ad gelirse (tyro'da yeni bir uygulamaya yeni bir ikon
 *    seçilmiştir) tam set AYRI BİR CHUNK olarak, yalnızca o an indirilir.
 *    Yani davranış eskisiyle birebir aynı kalır — 5 MB'ı herkese peşin
 *    ödetmek yerine, gerçekten gerektiğinde bir kez ödeyen kişiye ödetiriz.
 *
 * Yeni bir ikon kalıcılaşırsa (katalogda kalacaksa) adını `REGISTRY`'ye ekle;
 * o zaman tembel yükleme hiç tetiklenmez. Katalogdaki güncel listeyi almak için:
 *   pac org fetch --environment <TYRO> --xml \
 *     "<fetch><entity name='tyro_launcherapp'><attribute name='tyro_iconname'/></entity></fetch>"
 */
import AddInvoiceIcon from "@hugeicons/core-free-icons/AddInvoiceIcon"
import AiBookIcon from "@hugeicons/core-free-icons/AiBookIcon"
import AiBrain02Icon from "@hugeicons/core-free-icons/AiBrain02Icon"
import AiChipIcon from "@hugeicons/core-free-icons/AiChipIcon"
import AiLaptopIcon from "@hugeicons/core-free-icons/AiLaptopIcon"
import Analytics01Icon from "@hugeicons/core-free-icons/Analytics01Icon"
import AnalyticsUpIcon from "@hugeicons/core-free-icons/AnalyticsUpIcon"
import ArtificialIntelligenceIcon from "@hugeicons/core-free-icons/ArtificialIntelligence01Icon"
import CargoShipIcon from "@hugeicons/core-free-icons/CargoShipIcon"
import ChartLineData01Icon from "@hugeicons/core-free-icons/ChartLineData01Icon"
import ChartHistogramIcon from "@hugeicons/core-free-icons/ChartHistogramIcon"
import ClipboardIcon from "@hugeicons/core-free-icons/ClipboardIcon"
import Coins02Icon from "@hugeicons/core-free-icons/Coins02Icon"
import CompassIcon from "@hugeicons/core-free-icons/CompassIcon"
import DocumentValidationIcon from "@hugeicons/core-free-icons/DocumentValidationIcon"
import Office365Icon from "@hugeicons/core-free-icons/Office365Icon"
import Package01Icon from "@hugeicons/core-free-icons/Package01Icon"
import Robot01Icon from "@hugeicons/core-free-icons/Robot01Icon"
import SignatureIcon from "@hugeicons/core-free-icons/SignatureIcon"
import Target02Icon from "@hugeicons/core-free-icons/Target02Icon"
import Telescope02Icon from "@hugeicons/core-free-icons/Telescope02Icon"

/**
 * Adla çözülen İKİ kaynak vardır ve ikisi de burada olmak ZORUNDA:
 *   1. Dataverse katalogu (`tyro_launcherapp.tyro_iconname`) — asistanlar ve
 *      iş uygulamaları.
 *   2. UYGULAMANIN KENDİ ekranları — `AppLauncher`'daki `OPERATION_PAGES`
 *      (Sefer Takibi, E.M Bakış, Sabit Giderler, Projeler) ikon adlarını da
 *      metin olarak veriyor ve aynı `IconOrLogo`'dan geçiyor.
 *
 * İkincisi ilk yazımda atlanmıştı ve sonucu şuydu: ana ekrana giren HERKES,
 * dört ikon kayıtta bulunamadığı için 5,4 MB'lık tam seti indirmeye başlıyor
 * ve o gelene kadar kartlarda "?" görüyordu — yani bütün optimizasyon
 * dashboard'a girildiği anda kendini iptal ediyordu. Kayda yeni bir ad
 * eklerken kuralı hatırla: `iconName` olarak GEÇEN her sabit ad buraya girer;
 * tembel yedek yalnızca Dataverse'ten gelen ÖNGÖRÜLEMEYEN adlar içindir.
 */
/** Katalogda geçen adlar (canlı `tyro_launcherapp` + `seedConfig`) + uygulama sayfaları. */
const REGISTRY = {
  // Canlı katalogda geçen ve eksik kalan üç ad: yoksa HER açılışta tam set (1,17 MB) iniyordu.
  AddInvoiceIcon,
  AiBookIcon,
  AiBrain02Icon,
  AiChipIcon,
  AiLaptopIcon,
  Analytics01Icon,
  AnalyticsUpIcon,
  ArtificialIntelligenceIcon,
  CargoShipIcon,
  ChartHistogramIcon,
  ChartLineData01Icon,
  ClipboardIcon,
  Coins02Icon,
  CompassIcon,
  DocumentValidationIcon,
  Office365Icon,
  Package01Icon,
  Robot01Icon,
  SignatureIcon,
  Target02Icon,
  Telescope02Icon,
}

/** Tembel yüklenen tam set — yalnızca tanınmayan bir ad gelirse. */
let fullSet = null
let fullSetPromise = null

export function getIconByName(name) {
  if (!name) return null
  return REGISTRY[name] ?? fullSet?.[name] ?? null
}

/**
 * Tam seti getirir. Aynı sekmede en fazla BİR kez ağa çıkar: söz nesnesi
 * saklanır, ikinci çağıran aynı indirmeyi bekler.
 */
export function loadFullIconSet() {
  if (fullSet) return Promise.resolve(fullSet)
  // Başarısızlık saklanmaz: reddedilen söz tutulursa bir kerelik ağ hatası,
  // sekme kapanana kadar o ikonun bir daha hiç denenmemesi demek olurdu.
  fullSetPromise ??= import("@hugeicons/core-free-icons")
    .then((mod) => {
      fullSet = mod
      return mod
    })
    .catch((err) => {
      fullSetPromise = null
      throw err
    })
  return fullSetPromise
}

export { REGISTRY as iconRegistry }
