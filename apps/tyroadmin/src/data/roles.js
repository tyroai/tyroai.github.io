// Rol şablonları ve birimlerin varsayılan rolü. Kişinin yetkisi buradan gelir; elle değiştirilen hücre "özel" olur (state/access.js).
import { APP_IDS } from "./apps.js"

const CODE = { "-": "yok", g: "gorur", d: "duzenler", y: "yonetir" }
/** Sıra: tyro, forecast, stock, project, franchise, ticket, sign, trade */
const of = (s) => Object.fromEntries(APP_IDS.map((a, i) => [a, CODE[s[i]]]))
export const ROLES = [
  { id: "yonetici", name: "Yönetici", about: "Her uygulamayı ve bu paneli yönetir", panel: true, levels: of("yyyyyyyy") },
  { id: "ust", name: "Üst yönetim", about: "Her yeri görür", levels: of("dgggggdg") },
  { id: "satis", name: "Satış", about: "Tahmin, bayi ve teklif", levels: of("ddggddd-") },
  { id: "bayi", name: "Bayi ağı", about: "Bayiler ve hakediş", levels: of("dgg-ddd-") },
  { id: "finans", name: "Finans", about: "Kâr, tahsilat ve sözleşme", levels: of("dgg-ggdg") },
  { id: "operasyon", name: "Operasyon", about: "Depo, sefer ve üretim", levels: of("dgdg-dgd") },
  { id: "pazarlama", name: "Pazarlama", about: "Proje ve marka", levels: of("dg-dgdg-") },
  { id: "urun", name: "Ürün", about: "Proje ve veri", levels: of("ddgd-dg-") },
  { id: "ik", name: "İnsan kaynakları", about: "Proje ve belge", levels: of("d--d-dd-") },
  { id: "hukuk", name: "Hukuk", about: "Sözleşme ve uyum", levels: of("d--gggyg") },
  { id: "bt", name: "BT desteği", about: "Destek ve bakım", levels: of("dggdgyg-") },
  { id: "misafir", name: "Misafir", about: "Yalnız çalışma alanı", levels: of("g-------") },
]
/** Birim → yeni gelenin başladığı rol */
export const DEPT_ROLE = { "Yönetim": "ust", "Satış": "satis", "Bayi Ağı": "bayi", "Finans": "finans", "Operasyon": "operasyon", "Pazarlama": "pazarlama", "Ürün": "urun", "İnsan Kaynakları": "ik", "Hukuk": "hukuk", "BT": "bt" }
/** Birimi dışında rolü olanlar */
export const PERSON_ROLE = { k1: "yonetici", k24: "yonetici", k35: "yonetici" }
/** Şablondan ayrılanlar: [kişi, uygulama, düzey, kaç gün önce, neden] · değişiklik kaydında da aynı satır durur */
export const SPECIAL = [
  ["k3", "forecast", "yonetir", 26, "Satış planının sahibi"], ["k3", "franchise", "yonetir", 26, "Bayi ağının sahibi"],
  ["k10", "stock", "yonetir", 24, "Depoların sahibi"], ["k10", "trade", "yonetir", 24, "Seferlerin sahibi"],
  ["k51", "stock", "yonetir", 21, "Sayım ayarını o yapar"], ["k64", "franchise", "yonetir", 19, "Kademe ayarları"],
  ["k9", "sign", "yonetir", 18, "Ödeme talimatı şablonları"], ["k11", "project", "yonetir", 17, "Kampanya takvimi"],
  ["k13", "project", "yonetir", 15, "Ürün yol haritası"], ["k22", "project", "gorur", 14, "Yalnız izliyor"],
  ["k16", "forecast", "yonetir", 12, "Senaryoları o kuruyor"], ["k4", "trade", "gorur", 11, "Kurumsal müşteri seferleri"],
  ["k40", "trade", "gorur", 9, "Kilit müşteri seferleri"], ["k28", "stock", "duzenler", 8, "Veri denetimi"],
  ["k54", "franchise", "gorur", 6, "Bayi siparişleri"], ["k63", "stock", "gorur", 4, "Uyum denetimi"],
]
/** Ayrılmış ya da izinde: girişi kapalı */
export const OFF = ["k57"]
