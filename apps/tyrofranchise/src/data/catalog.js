// Paketler, kademeler, oranlar ve adımlar: bütün kurallar burada. Fiyatlar KDV hariç, aylık bedel; yıllık = 10 ay.
export const VAT = 0.2
export const GRACE = 10  // hoşgörü: vadesi en çok bu kadar gün geçen abonelik hâlâ canlıdır, ertesi gün kayıptır
export const SOON = 14   // vadesine en çok bu kadar gün kalan "yaklaşan"dır (ekrandaki "2 hafta" ufku)
export const HORIZON = 45 // yenileme kuyruğunun ufku
export const YEAR = 365, MONTHLY = 30 // dönem boyu (gün)

/** el: fiyat esnekliği (%1 zam → yüzde kaç ek kayıp) · keep: yenileme eğilimi farkı · term: terminal ister */
export const PACKAGES = [
  { id: "asistan", name: "Asistan", price: 1190, term: false, el: 0.58, keep: 0.03, share: 17, note: "Müşteriye yazılı ve sesli yanıt" },
  { id: "kasa", name: "Kasa", price: 1340, term: true, el: 0.45, keep: 0, share: 27, note: "Satış ve tahsilat terminali" },
  { id: "stok", name: "Stok", price: 960, term: true, el: 0.55, keep: -0.02, share: 17, note: "Raf sayımı ve sipariş önerisi" },
  { id: "randevu", name: "Randevu", price: 870, term: false, el: 0.5, keep: 0.02, share: 18, note: "Takvim ve hatırlatma" },
  { id: "sadakat", name: "Sadakat", price: 640, term: false, el: 0.78, keep: -0.05, share: 12, note: "Puan ve geri çağırma" },
  { id: "rapor", name: "Rapor", price: 520, term: false, el: 0.86, keep: 0.01, share: 9, note: "Günlük özet ve öngörü" },
]
export const pkg = (id) => PACKAGES.find((p) => p.id === id) ?? null
export const PLANS = ["Yıllık", "Aylık"]
/** Her temmuzda yeni liste: geçmiş ödeme kendi gününün fiyatıyla durur */
export const RAISE = 1.29

export const TYPES = [
  { id: "kafe", name: "Kafe", w: [4, 5, 2, 0, 3, 1] }, { id: "lokanta", name: "Lokanta", w: [3, 6, 3, 1, 2, 1] }, { id: "kuafor", name: "Kuaför", w: [2, 1, 1, 8, 3, 1] }, { id: "butik", name: "Butik", w: [2, 5, 4, 0, 3, 1] },
  { id: "market", name: "Market", w: [1, 6, 6, 0, 1, 2] }, { id: "firin", name: "Fırın", w: [1, 6, 3, 0, 1, 1] }, { id: "klinik", name: "Klinik", w: [5, 1, 1, 8, 0, 1] }, { id: "spor", name: "Spor Salonu", w: [3, 2, 0, 6, 2, 1] },
  { id: "cicek", name: "Çiçekçi", w: [3, 4, 3, 1, 1, 1] }, { id: "servis", name: "Oto Servis", w: [3, 2, 4, 5, 0, 2] }, { id: "kirtasiye", name: "Kırtasiye", w: [1, 5, 5, 0, 1, 1] }, { id: "veteriner", name: "Veteriner", w: [3, 1, 2, 7, 1, 1] },
]

/** Kademe koşulları ve hakediş oranları (kurgusal). need: bir üst kademeye geçiş ölçütleri bu kademenin satırında durur */
export const TIERS = [
  { id: "Işık", rank: 1, first: 0.28, renew: 0.12, need: null },
  { id: "Alev", rank: 2, first: 0.32, renew: 0.15, need: { live: 45, renewal: 0.76, score: 55 } },
  { id: "Yıldız", rank: 3, first: 0.36, renew: 0.18, need: { live: 95, renewal: 0.79, score: 62 } },
]
export const tierOf = (id) => TIERS.find((t) => t.id === id) ?? TIERS[0]
export const BONUS = { rate: 0.04, over: 0.85, min: 4 } // yenileme primi: ayda en az 4 karar, oran %85 ve üstü
export const BRAND = 0.045 // marka katkısı: ayın net cirosundan
/** Hakediş onay zinciri; `who` o adımda bekleyen kişi */
export const STEPS = [
  { id: "hazir", label: "Hazırlandı", who: "Tamer Olgun" }, { id: "bayi", label: "Bayi Geliştirme", who: "Poyraz Eren" }, { id: "onay", label: "Onayında", who: "Ömer Gümüş" }, { id: "odeme", label: "Ödemede", who: "Pelin Kocabaş" }, { id: "odendi", label: "Ödendi", who: null },
]
export const DISPUTES = ["Eksik satış", "İade kesintisi", "Yanlış oran", "Prim"]
/** Aday yolu; `days` adımın hedef süresi. Son adım onaylanınca bayi açılır */
export const STAGES = [
  { id: "basvuru", label: "Başvuru", days: 5 }, { id: "gorusme", label: "Görüşme", days: 14 }, { id: "bolge", label: "Bölge", days: 12 }, { id: "sozlesme", label: "Sözleşme", days: 18 }, { id: "egitim", label: "Eğitim", days: 21 },
]
export const DOCS = [["kimlik", "Kimlik"], ["vergi", "Vergi levhası"], ["mali", "Mali tablo"], ["yer", "Kira sözleşmesi"]]
export const MODULES = ["Kurulum", "Satış", "Destek", "Yenileme", "Hesap"]
export const LEAVE = ["İşletme kapandı", "Fiyat", "Başka çözüm", "Ulaşılamadı"]
export const VISIT_KINDS = ["Olağan", "Denetim", "Kurtarma", "Açılış"]
/** Aynı ildeki yeni aday bu kadar yakındaysa koruma alanına girer (km) */
export const PROTECT_KM = 6
