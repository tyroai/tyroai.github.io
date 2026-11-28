import Building03Icon from "@hugeicons/core-free-icons/Building03Icon"
import File01Icon from "@hugeicons/core-free-icons/File01Icon"
import ShieldKeyIcon from "@hugeicons/core-free-icons/ShieldKeyIcon"
import UserGroupIcon from "@hugeicons/core-free-icons/UserGroupIcon"

/**
 * Güvenlik ekranının DÖRT MERCEĞİ — aynı matrise dört yönden bakış.
 *
 * Sıra bir okuma sırasıdır: önce KİM (kişiler), sonra NEYİ (sayfalar,
 * merkezler), en sonda NİYE (roller — yetkinin geldiği yer). Rol en sonda,
 * çünkü bir yönetici önce somut soruyu sorar ("Özgür neleri görüyor"),
 * mekanizmayı ancak cevap şaşırtıcı çıkınca merak eder.
 */
export const VIEWS = [
  { id: "people", labelKey: "security.view.people", icon: UserGroupIcon },
  { id: "routes", labelKey: "security.view.routes", icon: File01Icon },
  { id: "centers", labelKey: "security.view.centers", icon: Building03Icon },
  { id: "roles", labelKey: "security.view.roles", icon: ShieldKeyIcon },
]

/**
 * Arama katlaması — `foldTr`in AKSANLARI DA DÜŞÜREN sürümü.
 *
 * ⚠️ Fark bilinçli. `foldTr` (Sabit Giderler) yalnızca tr-küçültme + ı→i
 * yapar, çünkü orada vurgu işaretlemesi 1:1 uzunluk sözüne dayanıyor —
 * "Özgür" yazan bir kullanıcı orada zaten "Özgür" arıyor. Burası bir KİŞİ
 * DİZİNİ: klavyesinde Türkçe olmayan ya da acelesi olan yönetici "ozgur"
 * yazar ve Özgür Özcan'ı bulamazsa dizin işe yaramaz.
 *
 * Katlama tek karakterlik eşlemelerle (uzunluk yine korunur): ı/i, ğ/g,
 * ü/u, ş/s, ö/o, ç/c. `normalize("NFD")` KULLANILMAZ — bileşik karakterleri
 * ayırıp uzunluğu değiştirir ve ileride biri bu fonksiyonu vurgu
 * işaretlemesinde kullanmaya kalkarsa sessizce kayar.
 */
export { foldSearch } from "@/lib/foldSearch"
