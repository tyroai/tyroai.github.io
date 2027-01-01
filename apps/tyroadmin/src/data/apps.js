// Uygulamalar: ad, kendi ışığı, küçük işareti ve panelden yönetilen ayarları. Sıra her ekranda aynıdır.
import { TYRO_ADMIN, TYRO_APPS } from "@tyro/brand/tyroApps.js"
import { PRODUCT_COLOR, PRODUCT_COLORS } from "@tyro/brand/productColors.js"

/** Uygulamanın tek satırı ve kendi ayarları: [anahtar, ad, açıklama, seçenekler [[değer, ad]], varsayılan] */
const MORE = {
  tyro: { does: "Çalışma alanı", set: [["karsila", "Açılışta günün özeti", "Takvim, posta ve görevler tek kartta", null, true], ["sohbet", "Sohbet geçmişi", "Kişinin eski konuşmaları ne kadar durur", [[30, "30 gün"], [90, "90 gün"], [365, "1 yıl"]], 90], ["ek", "En büyük ek", "Sohbete bırakılan dosya", [[10, "10 MB"], [25, "25 MB"], [50, "50 MB"]], 25]] },
  forecast: { does: "Satış tahmini", set: [["ufuk", "Tahmin ufku", "Kaç ay ileri bakılır", [[6, "6 ay"], [12, "12 ay"], [18, "18 ay"]], 12], ["kilit", "Plan kilidi", "Ay başladıktan sonra plan değişmez", null, true], ["esik", "Sapma uyarısı", "Gerçekleşen bu kadar saparsa haber ver", [[5, "%5"], [10, "%10"], [15, "%15"]], 10]] },
  stock: { does: "Stok ve depo", set: [["yas", "Yaşlı stok", "Kaç günden sonra yaşlı sayılır", [[90, "90 gün"], [120, "120 gün"], [180, "180 gün"]], 120], ["sayim", "Sayım sıklığı", "Her depo ne kadar arayla sayılır", [["ay", "Aylık"], ["ceyrek", "Üç aylık"], ["yil", "Yıllık"]], "ceyrek"], ["eksi", "Eksi stok uyarısı", "Stok sıfırın altına inince haber ver", null, true]] },
  project: { does: "Proje ve görev", set: [["gecikme", "Gecikme uyarısı", "Teslimden kaç gün önce", [[1, "1 gün"], [3, "3 gün"], [7, "7 gün"]], 3], ["yuk", "Dolu sayılan hafta", "Kişi başına çalışma saati", [[35, "35 saat"], [40, "40 saat"], [45, "45 saat"]], 40], ["konuk", "Dışarıdan katılım", "Kadro dışından kişi projeye eklenir", null, false]] },
  franchise: { does: "Bayi ağı", set: [["uyum", "Aday uyum eşiği", "Altındaki aday listede soluk durur", [[60, "60"], [70, "70"], [80, "80"]], 70], ["yenile", "Yenileme hatırlatması", "Sözleşme bitmeden ne kadar önce", [[30, "30 gün"], [60, "60 gün"], [90, "90 gün"]], 60], ["onay", "Hakedişte çift onay", "Ödemeden önce iki kişi bakar", null, true]] },
  ticket: { does: "Destek talepleri", set: [["ilk", "İlk yanıt süresi", "Talep bu süreyi geçince kızarır", [[1, "1 saat"], [4, "4 saat"], [8, "8 saat"]], 4], ["kapat", "Yanıtsız talebi kapat", "Talep sahibi dönmezse", [[3, "3 gün"], [7, "7 gün"], [14, "14 gün"]], 7], ["anket", "Memnuniyet sorusu", "Talep kapanınca sorulur", null, true]] },
  sign: { does: "İmza ve kartvizit", set: [["sure", "İmza bekleme süresi", "Sonra belge geri döner", [[3, "3 gün"], [7, "7 gün"], [14, "14 gün"]], 7], ["sablon", "Yalnız kurumsal şablon", "Kişi kendi şablonunu kuramaz", null, true], ["foto", "İmzada fotoğraf", "E-posta imzasında yüz görünür", null, false]] },
  trade: { does: "Sefer ve kâr", set: [["gecik", "Gecikme uyarısı", "Varış bu kadar kayarsa haber ver", [[1, "1 gün"], [2, "2 gün"], [3, "3 gün"]], 2], ["kur", "Kur kaynağı", "Kâr zarar hangi kurla okunur", [["gun", "Günün kuru"], ["sozlesme", "Sözleşme kuru"]], "sozlesme"], ["belge", "Eksik belge uyarısı", "Sefer belgesiz yola çıkınca", null, true]] },
}
export const APPS = TYRO_APPS.map((a) => ({ id: a.id, word: a.word, name: a.word ? `tyro ${a.word}` : "tyro", short: a.word ? a.word[0].toLocaleUpperCase("tr") + a.word.slice(1) : "tyro", path: a.path, tone: `var(--u-${a.id})`, color: PRODUCT_COLORS[a.id] ?? PRODUCT_COLOR, ...MORE[a.id] }))
/** "Trade'i açmadı": adların okunuşuna göre belirtme eki */
const ACC = { tyro: "tyro'yu", forecast: "Forecast'i", stock: "Stock'u", project: "Project'i", franchise: "Franchise'ı", ticket: "Ticket'ı", sign: "Sign'ı", trade: "Trade'i", admin: "Yönetim'i" }
export const appAcc = (id) => ACC[id]
/** Yönetim paneli: yetki tablosunda yok, oturum ve hata kaydında var */
export const PANEL = { id: "admin", word: "admin", name: "tyro admin", short: "Yönetim", path: TYRO_ADMIN.path, tone: "var(--u-admin)", color: PRODUCT_COLORS.admin, does: "Yönetim paneli", set: [] }
export const APP_IDS = APPS.map((a) => a.id)
const byId = new Map([...APPS, PANEL].map((a) => [a.id, a]))
export const app = (id) => byId.get(id) ?? PANEL
/** Kimseye kapanmaz: kişi kendini dışarıda bırakamaz */
export const ALWAYS = "tyro"
