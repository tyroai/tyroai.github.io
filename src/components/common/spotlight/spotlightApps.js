// Aramada tyro uygulamaları: adla da işle de bulunur ("imza", "gemi", "bayi"). Ana uygulamanın içindeki sayfalar
// (`inside`) zaten "Sayfalar" grubunda.
import AnalyticsUpIcon from "@hugeicons/core-free-icons/AnalyticsUpIcon"
import CargoShipIcon from "@hugeicons/core-free-icons/CargoShipIcon"
import Package01Icon from "@hugeicons/core-free-icons/Package01Icon"
import SignatureIcon from "@hugeicons/core-free-icons/SignatureIcon"
import Store01Icon from "@hugeicons/core-free-icons/Store01Icon"
import Target02Icon from "@hugeicons/core-free-icons/Target02Icon"
import UserSettings01Icon from "@hugeicons/core-free-icons/UserSettings01Icon"
import { PRODUCT_COLORS, PRODUCT_COLORS_DARK } from "@/tyro-brand/productColors"
import { TYRO_ADMIN, appHint, openApps } from "@/tyro-brand/tyroApps"

const MORE = {
  forecast: [AnalyticsUpIcon, "tahmin satış talep senaryo bütçe hedef mevsim demand sales budget"],
  stock: [Package01Icon, "stok depo envanter yaşlandırma ambar inventory warehouse"],
  project: [Target02Icon, "proje ekip kaynak kapasite takvim görev plan team capacity"],
  franchise: [Store01Icon, "bayi bayilik hakediş yenileme abonelik tahsilat dealer renewal payout"],
  sign: [SignatureIcon, "imza kartvizit linkedin kapak yaka kartı marka signature business card"],
  admin: [UserSettings01Icon, "yönetim paneli yetki kullanıcı oturum hata kayıt ayar organizasyon admin access users logs"],
  trade: [CargoShipIcon, "ticaret gemi sefer yük navlun liman emtia demuraj voyage ship freight"],
}

export const spotlightApps = () =>
  [...openApps("tyro"), TYRO_ADMIN].filter((a) => a.word && !a.inside).map((a) => ({
    key: `app:${a.id}`,
    kind: "app",
    id: a.id,
    label: `tyro ${a.word}`,
    word: a.word,
    path: a.path,
    sub: appHint(a),
    icon: MORE[a.id]?.[0],
    keys: `${MORE[a.id]?.[1] ?? ""} ${a.hint} ${a.en}`,
    tone: PRODUCT_COLORS[a.word],
    toneDark: PRODUCT_COLORS_DARK[a.word],
  }))
