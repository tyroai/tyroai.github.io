// İmza koleksiyonu. photo: fotoğraf kullanır · banner: afiş tasarımın parçasıdır (diğerlerinde altına eklenir)
export const SIGNATURES = [
  { id: "cizgi", label: "Çizgi" }, { id: "antet", label: "Antet" }, { id: "dijital", label: "Dijital kart", photo: true }, { id: "portre", label: "Portre", photo: true },
  { id: "kurumsal", label: "Kurumsal" }, { id: "ters", label: "Ters" }, { id: "afis", label: "Afiş", banner: true }, { id: "fisilti", label: "Fısıltı" },
  { id: "gecekart", label: "Gece kartı" }, { id: "karekod", label: "Karekod" },
]
/** Kaldırılan tasarımlar: eski kayıt yeni karşılığıyla açılır */
export const HEIR = { muhur: "dijital", kartvizit: "dijital", kunye: "antet", pasaport: "kurumsal", manset: "gecekart", ikiyuz: "gecekart", harf: "karekod" }
/** Dokunulabilir parçalar: imzada data-part, mercek adresi #/imza/<parça> */
export const PARTS = { name: "Ad", role: "Unvan", company: "Şirket", phone: "Cep", office: "Santral", mail: "E-posta", web: "Web", linkedin: "LinkedIn", address: "Adres", photo: "Fotoğraf", mark: "İşaret", qr: "Dijital kart", banner: "Afiş", closing: "Kapanış" }
/** İmzanın üstündeki son söz. Kayıtta kimliği ya da kişinin kendi metni durur; boşsa imzada yer kaplamaz */
export const CLOSINGS = [["saygi", "Saygılarımla", "Best regards"], ["iyi", "İyi çalışmalar", "Kind regards"], ["tesekkur", "Teşekkürler", "Many thanks"], ["sevgi", "Sevgiler", "Warmly"]].map(([id, tr, en]) => ({ id, tr, en }))
export const closingText = (v, lang = "tr") => { const c = CLOSINGS.find((x) => x.id === v); return c ? (lang === "en" ? c.en : lang === "both" ? `${c.tr} / ${c.en}` : c.tr) : (v ?? "") }
