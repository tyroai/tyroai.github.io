
export const EXPENSE_CATEGORY_PAIRS = [
  ["Konaklama (Yurtiçi)", "y.içi konaklama"],
  ["Seyahat yemek (Yurtiçi)", "y.içi seyahat yemek"],
  ["Ulaşım (Yurtiçi)", "y.içi ulaşım"],
  ["Yemek (Yurtiçi)", "y.içi yemek"],
  ["Kargo (Yurtiçi)", "Yurtiçi Kargo Giderleri"],
  ["Götürü giderler (Yurtdışı)", "y.dışı götürü giderler"],
  ["Konaklama (Yurtdışı)", "y.dışı konaklama"],
  ["Ulaşım (Yurtdışı)", "y.dışı ulaşım"],
  ["Yemek (Yurtdışı)", "y.dışı yemek"],
  ["Çıkış ve pasaport harç (Yurtdışı)", "Yurtdışı Çıkış ve Pasaport Harç"],
  ["Kargo (Yurtdışı)", "Yurtdışı Kargo Giderleri"],
  ["Ağırlama ve konaklama", "Ağırlama ve Konaklama Gid."],
  ["Analiz giderleri", "Analiz Giderleri"],
  ["Bağış ve yardım", "Bağış ve Yardım Giderleri"],
  ["Bilgisayar malzemeleri bakım o.", "Bilgisayar Malzemeleri Bakım O."],
  ["Bina ve çevre bakım onarım", "Bina ve Çevre Bakım Onarım Gid"],
  ["Demirbaşlar bakım onarım", "Demirbaşlar Bakım Onarım Gider"],
  ["Departman yemek ekip", "Departman yemek ekip"],
  ["Diğer çeşitli giderler", "Diğer Çeşitli Giderler"],
  ["Diğer haberleşme", "Diğer Haberleşme"],
  ["Diğer işlemler", "Diğer İşlemler"],
  ["Diğer kkeg", "Diğer KKEG"],
  ["Diğer temsil ağırlama", "Diğer Temsil Ağırlama Gid."],
  ["Diğer vergiler", "Diğer Vergiler"],
  ["Dışardan sağlanan pers. gider.", "Dışardan Sağlanan Pers. Gider."],
  ["Eğitim giderleri", "Eğitim Giderleri"],
  ["Fazla mesai ulaşım", "Fazla Mesai Ulaşım Gideri"],
  ["Fazla mesai yemek", "Fazla Mesai Yemek Gideri"],
  ["Gider kaydedilen küçük demirbaşlar", "Gider Kaydedilen Küçük Demirbaşlar"],
  ["Giyim yardımı", "Giyim Yardımı"],
  ["İlaç ve tedavi", "İlaç ve Tedavi Giderleri"],
  ["Kayıt tescil", "Kayıt Tescil Giderleri"],
  ["Kırtasiye", "Kırtasiye Gid."],
  ["Lisans bakım güncelleme", "Lisans Bakım Güncelleme Giderl"],
  ["Matbaa", "Matbaa Giderleri"],
  ["Noter", "Noter Giderleri"],
  ["Oda aidatları", "Oda Aidatları"],
  ["Otel rezervasyon", "OTEL REZERVASYON"],
  ["Sertifika", "Sertifika Giderleri"],
  ["Sosyal aktivite", "Sosyal Aktivite Gd."],
  ["Taşıt akaryakıt", "Taşıt Akaryakıt Gid."],
  ["Taşıt bakım onarım", "Taşıt Bakım Onarım Gid."],
  ["Taşıt hgs/ogs", "Taşıt HGS/OGS Gid."],
  ["Taşıt kira", "Taşıt Kira Giderleri"],
  ["Taşıt otopark", "Taşıt Otopark Gid."],
  ["Temizlik", "Temizlik Giderleri"],
  ["Temizlik malzemesi", "Temizlik Malzemesi Giderleri"],
  ["Temsil ağırlama yemek", "Temsil Ağırlama Yemek Giderler"],
  ["Tesis, makine ve cihazlar bakım", "Tesis, Makine ve Cihazlar Bakım"],
  ["Ticaret odası", "Ticaret Odası Gideri"],
  ["Toplantı ve organizasyon", "Toplantı ve Organizasyon Gider"],
  ["Toplantı, fuar ve organizasyon", "Toplantı, Fuar ve Organizasyon"],
  ["Uçuş rezervasyon", "UÇUŞ REZERVASYON"],
  ["Vergi cezaları", "Vergi Cezaları"],
]

export const EXPENSE_CATEGORIES = EXPENSE_CATEGORY_PAIRS.map(([title]) => title)

export const COMPANIES = {
  "TYAG": "TYRO TARIM ÜRÜNLERİ TİCARET ANONİM ŞİRKETİ",
  "TYEN": "TYRO ENERJİ ÜRETİM ANONİM ŞİRKETİ",
  "TYHL": "TYRO HOLDING A.Ş.",
  "TYIN": "TYRO INTERNATIONAL FZE",
  "TYLJ": "TYRO LOJİSTİK VE DEPOLAMA HİZMETLERİ ANONİM ŞİRKETİ",
  "TYOT": "TYRO OTOMOTİV VE MAKİNE SANAYİ ANONİM ŞİRKETİ",
  "TYRT": "TYRO PERAKENDE GIDA ÜRÜNLERİ SANAYİ VE TİCARET A.Ş.",
  "TYTC": "TYRO TECH YAZILIM DANIŞMANLIK HİZMETLERİ TİCARET ANONİM ŞİRKETİ"
}

export const COMPANY_CODES = Object.keys(COMPANIES)

export const CURRENCIES = ["TRY", "USD", "EUR", "GBP"]

export const ADVANCE_PURPOSES = {
  business: "İş",
  fair: "Fuar",
  congress: "Kongre",
  visit: "Müşteri Ziyareti",
  other: "Diğer",
}

export const PAYMENT_MODES = { bank: "Bank", cash: "Case" }
